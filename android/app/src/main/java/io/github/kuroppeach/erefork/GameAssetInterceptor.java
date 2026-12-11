package io.github.kuroppeach.erefork;

import android.content.ContentResolver;
import android.content.UriPermission;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.InputStream;
import java.util.List;

/**
 * 把 {@code eeip://__game__/res/...} 映射到游戏目录里的真实文件。
 *
 * <h3>为什么需要它</h3>
 * 上游 PC 版（Electron）在 {@code background.js} 里用
 * {@code protocol.handle('eeip', ...)} 注册了这个自定义协议，
 * 启动器渲染层用 {@code resolveGameAssetUrl()} 生成
 * {@code eeip://__game__/res/icons/xxx.png} 这类 URL 来显示
 * 道具图标、服装立绘、战役背景、魔物卡面、攻城器械、叠加层。
 *
 * <p>安卓这边是 Capacitor + WebView，没有 Electron 主进程，
 * 协议没人处理 → 这些图片全部加载失败（上游有 markAssetBroken 降级，
 * 所以不会裂图，但也看不到）。本类补上这一环。
 *
 * <h3>为什么用 SAF 而不是直接读文件</h3>
 * 游戏目录是用户通过系统文件选择器授权的（Storage Access Framework），
 * 拿到的是 {@code content://} 树 URI，不是文件路径。
 * 所以这里必须走 DocumentsContract 逐段拼 document URI。
 */
final class GameAssetInterceptor {

    private static final String TAG = "EreGameAsset";
    private static final String SCHEME_PREFIX = "eeip://__game__/";
    private static final String AUTHORITY = "com.android.externalstorage.documents";

    private GameAssetInterceptor() {}

    /** 该请求是否需要我们接手 */
    static boolean matches(WebResourceRequest request) {
        if (request == null) return false;
        Uri url = request.getUrl();
        return url != null && "eeip".equals(url.getScheme());
    }

    /**
     * 读取资源。失败一律返回 null，交给 WebView 走正常错误流程
     * （上游的 @error 会触发 markAssetBroken，图片隐藏而不是裂图）。
     */
    static WebResourceResponse intercept(ContentResolver resolver, Uri url) {
        if (resolver == null || url == null) return null;

        String raw = url.toString();
        if (!raw.startsWith(SCHEME_PREFIX)) {
            Log.w(TAG, "非 __game__ 路径，跳过: " + raw);
            return null;
        }

        // eeip://__game__/res/icons/a.png -> res/icons/a.png
        // 去掉查询串（缓存戳），并防止 ..  越权
        String rel = raw.substring(SCHEME_PREFIX.length());
        int q = rel.indexOf('?');
        if (q >= 0) rel = rel.substring(0, q);
        if (rel.isEmpty() || rel.contains("..")) {
            Log.w(TAG, "非法资源路径: " + raw);
            return null;
        }

        Uri treeUri = findGameTreeUri(resolver);
        if (treeUri == null) {
            Log.w(TAG, "没有已授权的游戏目录，无法读取: " + rel);
            return null;
        }

        try {
            Uri docUri = buildDocumentUri(treeUri, rel);
            // 确认文件存在再开流，否则 openInputStream 抛异常不好看
            if (!documentExists(resolver, docUri)) {
                Log.w(TAG, "资源不存在: " + rel);
                return null;
            }
            InputStream in = resolver.openInputStream(docUri);
            if (in == null) return null;

            String mime = guessMimeType(rel);
            return new WebResourceResponse(
                    mime,
                    null,          // 二进制资源不需要字符集
                    200,
                    "OK",
                    buildHeaders(),
                    in);
        } catch (Exception e) {
            Log.w(TAG, "读取失败 " + rel + ": " + e.getMessage());
            return null;
        }
    }

    /**
     * 找已授权的游戏目录。优先取用户最近授权的那个。
     * 与 SafPlugin.restorePermission 用的是同一套持久化权限。
     */
    private static Uri findGameTreeUri(ContentResolver resolver) {
        List<UriPermission> perms = resolver.getPersistedUriPermissions();
        Uri fallback = null;
        for (UriPermission p : perms) {
            Uri uri = p.getUri();
            if (!p.isReadPermission() || uri == null) continue;
            if (!"content".equals(uri.getScheme())) continue;
            if (!AUTHORITY.equals(uri.getAuthority())) continue;
            if (!DocumentsContract.isTreeUri(uri)) continue;
            // 拿不到时间戳，取第一个可用的；有多个时行为与原 restorePermission 一致
            if (fallback == null) fallback = uri;
        }
        return fallback;
    }

    private static Uri buildDocumentUri(Uri treeUri, String relativePath) {
        String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
        int sep = treeDocId.indexOf(':');
        String volumeId = sep >= 0 ? treeDocId.substring(0, sep) : treeDocId;
        String basePath = sep >= 0 ? treeDocId.substring(sep + 1) : "";

        StringBuilder docId = new StringBuilder(volumeId).append(':');
        if (!basePath.isEmpty()) docId.append(basePath);
        for (String seg : relativePath.split("/")) {
            if (seg.isEmpty() || ".".equals(seg)) continue;
            docId.append('/').append(seg);
        }
        return DocumentsContract.buildDocumentUriUsingTree(treeUri, docId.toString());
    }

    private static boolean documentExists(ContentResolver resolver, Uri docUri) {
        // 用五参 query：minSdk 是 25，带 CancellationSignal 的六参版本要 API 26+
        try (android.database.Cursor c = resolver.query(
                docUri,
                new String[] { DocumentsContract.Document.COLUMN_DOCUMENT_ID },
                null, null, null)) {
            return c != null && c.moveToFirst();
        } catch (Exception e) {
            return false;
        }
    }

    /** 只需要覆盖实际会出现的两类；其它按二进制流走 */
    private static String guessMimeType(String path) {
        String p = path.toLowerCase();
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".gif")) return "image/gif";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }

    private static java.util.Map<String, String> buildHeaders() {
        java.util.Map<String, String> h = new java.util.HashMap<>();
        // 资源是随游戏包更新的，短缓存足够；避免发版后还显示旧图
        h.put("Cache-Control", "public, max-age=300");
        return h;
    }
}
