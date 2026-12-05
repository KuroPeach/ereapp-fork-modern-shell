package io.github.kuroppeach.erefork;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.Log;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

@CapacitorPlugin(name = "Saf")
public class SafPlugin extends Plugin {

    private static final String TAG = "SafPlugin";
    private static final String AUTHORITY = "com.android.externalstorage.documents";

    @PluginMethod
    public void pickDirectory(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "onPicked");
    }

    @ActivityCallback
    public void onPicked(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("未选择目录");
            return;
        }
        Uri treeUri = data.getData();
        if (!isSupportedTreeUri(treeUri)) {
            call.reject("不支持的目录来源: " + (treeUri == null ? "null" : treeUri.getAuthority()));
            return;
        }
        try {
            getContext().getContentResolver().takePersistableUriPermission(
                    treeUri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (SecurityException e) {
            call.reject("无法持久化目录授权: " + e.getMessage(), e);
            return;
        }
        JSObject ret = new JSObject();
        ret.put("treeUri", treeUri.toString());
        ret.put("volumeId", getVolumeId(treeUri));
        ret.put("displayName", getDisplayName(treeUri));
        call.resolve(ret);
    }

    @PluginMethod
    public void restorePermission(PluginCall call) {
        String restored = null;
        ContentResolver resolver = getContext().getContentResolver();
        List<UriPermission> permissions = resolver.getPersistedUriPermissions();
        for (UriPermission permission : permissions) {
            Uri uri = permission.getUri();
            if (permission.isReadPermission() && isSupportedTreeUri(uri)) {
                restored = uri.toString();
                break;
            }
        }
        JSObject ret = new JSObject();
        ret.put("treeUri", restored);
        call.resolve(ret);
    }

    @PluginMethod
    public void childUri(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        String path = call.getString("path", "");
        if (path == null) {
            path = "";
        }
        if (path.contains("..")) {
            call.reject("非法路径: " + path);
            return;
        }
        try {
            Uri child = buildDocumentUri(treeUri, path);
            JSObject ret = new JSObject();
            ret.put("uri", child.toString());
            call.resolve(ret);
        } catch (IllegalArgumentException e) {
            call.reject("无法生成目录 URI: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void exists(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        String path = call.getString("path", "");
        if (path == null) {
            path = "";
        }
        boolean value = false;
        if (!path.contains("..")) {
            value = documentExists(
                    getContext().getContentResolver(), buildDocumentUri(treeUri, path));
        }
        JSObject ret = new JSObject();
        ret.put("value", value);
        call.resolve(ret);
    }

    @PluginMethod
    public void readText(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        String path = call.getString("path", "");
        if (path == null) {
            path = "";
        }
        if (path.contains("..")) {
            call.reject("非法路径: " + path);
            return;
        }
        ContentResolver resolver = getContext().getContentResolver();
        try (InputStream stream = resolver.openInputStream(buildDocumentUri(treeUri, path))) {
            if (stream == null) {
                call.reject("文件不存在: " + path);
                return;
            }
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int length;
            while ((length = stream.read(chunk)) != -1) {
                buffer.write(chunk, 0, length);
            }
            JSObject ret = new JSObject();
            ret.put("data", buffer.toString(StandardCharsets.UTF_8.name()));
            call.resolve(ret);
        } catch (FileNotFoundException e) {
            call.reject("文件不存在: " + path, e);
        } catch (Exception e) {
            call.reject("读取失败: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void writeText(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        String path = call.getString("path", "");
        String data = call.getString("data");
        if (path == null || path.trim().isEmpty()) {
            call.reject("path 不能为空");
            return;
        }
        if (path.contains("..")) {
            call.reject("非法路径: " + path);
            return;
        }
        if (data == null) {
            call.reject("data 不能为空");
            return;
        }
        ContentResolver resolver = getContext().getContentResolver();
        boolean backedUp = false;
        try {
            Uri target = buildDocumentUri(treeUri, path);
            if (!path.endsWith(".bak")) {
                // 先清掉可能残留的临时备份，再把旧文件备份为 <path>.bak。
                // 备份失败则不继续写入，避免旧内容丢失。
                deleteBackup(resolver, treeUri, path);
                backedUp = backupIfExists(resolver, treeUri, path);
            }
            try (OutputStream out = openForWrite(resolver, treeUri, path)) {
                out.write(data.getBytes(StandardCharsets.UTF_8));
                out.flush();
            }
            if (backedUp) {
                deleteBackup(resolver, treeUri, path);
            }
            JSObject ret = new JSObject();
            ret.put("uri", target.toString());
            call.resolve(ret);
        } catch (Exception e) {
            if (backedUp) {
                try {
                    restoreBackup(resolver, treeUri, path);
                    deleteBackup(resolver, treeUri, path);
                } catch (Exception restoreError) {
                    // 恢复失败时保留 .bak，便于手动恢复。
                    Log.e(TAG, "恢复备份失败: " + path, restoreError);
                }
            } else {
                // 备份过程中断时可能留下半个 .bak，清理掉。
                deleteBackup(resolver, treeUri, path);
            }
            Log.e(TAG, "写入失败: " + path, e);
            call.reject("写入失败: " + e.getMessage(), e);
        }
    }

    /**
     * 以 "wt" 截断模式打开文件；文件不存在时创建后再打开。
     */
    private OutputStream openForWrite(ContentResolver resolver, Uri treeUri, String path) throws IOException {
        Uri target = buildDocumentUri(treeUri, path);
        try {
            return resolver.openOutputStream(target, "wt");
        } catch (IOException | RuntimeException openError) {
            // 不存在的文件在不同 provider 上可能抛 FileNotFoundException 或
            // IllegalArgumentException；先确认不存在，再创建，避免误建重名文件。
            if (documentExists(resolver, target)) {
                if (openError instanceof IOException) {
                    throw (IOException) openError;
                }
                throw new IOException("无法打开文件: " + path, openError);
            }
            ensureParentDirectory(resolver, treeUri, path);
            Uri parent = buildDocumentUri(treeUri, getParentPath(path));
            Uri created = DocumentsContract.createDocument(
                    resolver, parent, "application/octet-stream", getFileName(path));
            if (created == null) {
                throw new IOException("无法创建文件: " + path);
            }
            return resolver.openOutputStream(created, "wt");
        }
    }

    /**
     * 把已有文件复制到 <path>.bak。文件本来不存在时返回 false。
     */
    private boolean backupIfExists(ContentResolver resolver, Uri treeUri, String path) throws IOException {
        Uri source = buildDocumentUri(treeUri, path);
        InputStream input;
        try {
            input = resolver.openInputStream(source);
        } catch (FileNotFoundException | IllegalArgumentException e) {
            // 不存在的文档在不同 provider 上可能抛 FileNotFoundException
            // 或 IllegalArgumentException。
            return false;
        }
        if (input == null) {
            return false;
        }
        try (InputStream in = input;
             OutputStream out = openForWrite(resolver, treeUri, path + ".bak")) {
            byte[] buffer = new byte[8192];
            int length;
            while ((length = in.read(buffer)) != -1) {
                out.write(buffer, 0, length);
            }
            out.flush();
        }
        return true;
    }

    /**
     * 写入失败时用 <path>.bak 覆盖回原文件。
     */
    private void restoreBackup(ContentResolver resolver, Uri treeUri, String path) throws IOException {
        Uri source = buildDocumentUri(treeUri, path + ".bak");
        InputStream in = resolver.openInputStream(source);
        if (in == null) {
            throw new IOException("备份文件不存在: " + path + ".bak");
        }
        try (InputStream input = in;
             OutputStream out = openForWrite(resolver, treeUri, path)) {
            byte[] buffer = new byte[8192];
            int length;
            while ((length = input.read(buffer)) != -1) {
                out.write(buffer, 0, length);
            }
            out.flush();
        }
    }

    /**
     * 删除临时备份；不存在视为成功。
     */
    private void deleteBackup(ContentResolver resolver, Uri treeUri, String path) {
        Uri backup = buildDocumentUri(treeUri, path + ".bak");
        if (!documentExists(resolver, backup)) {
            return;
        }
        try {
            DocumentsContract.deleteDocument(resolver, backup);
        } catch (FileNotFoundException e) {
            // 已经不存在
        } catch (Exception e) {
            Log.w(TAG, "删除临时备份失败: " + path + ".bak", e);
        }
    }

    @PluginMethod
    public void mkdirs(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        String path = call.getString("path", "");
        if (path == null || path.trim().isEmpty() || ".".equals(path)) {
            call.resolve();
            return;
        }
        if (path.contains("..")) {
            call.reject("非法路径: " + path);
            return;
        }
        try {
            ensureDirectory(getContext().getContentResolver(), treeUri, path);
            call.resolve();
        } catch (Exception e) {
            call.reject("创建目录失败: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        String path = call.getString("path", "");
        if (path == null || path.trim().isEmpty()) {
            call.reject("path 不能为空");
            return;
        }
        if (path.contains("..")) {
            call.reject("非法路径: " + path);
            return;
        }
        ContentResolver resolver = getContext().getContentResolver();
        JSObject ret = new JSObject();
        try {
            boolean deleted = DocumentsContract.deleteDocument(resolver, buildDocumentUri(treeUri, path));
            ret.put("value", deleted);
            call.resolve(ret);
        } catch (FileNotFoundException e) {
            ret.put("value", false);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("删除失败: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void childUris(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        JSArray paths = call.getArray("paths");
        if (paths == null) {
            call.reject("paths 不能为空");
            return;
        }
        JSArray uris = new JSArray();
        try {
            for (int i = 0; i < paths.length(); i++) {
                String path = paths.getString(i);
                if (path == null) {
                    path = "";
                }
                if (path.contains("..")) {
                    call.reject("非法路径: " + path);
                    return;
                }
                uris.put(buildDocumentUri(treeUri, path).toString());
            }
        } catch (Exception e) {
            call.reject("无法生成目录 URI: " + e.getMessage(), e);
            return;
        }
        JSObject ret = new JSObject();
        ret.put("uris", uris);
        call.resolve(ret);
    }

    @PluginMethod
    public void scanFiles(PluginCall call) {
        Uri treeUri = requireTreeUri(call);
        if (treeUri == null) {
            return;
        }
        String path = call.getString("path", "");
        if (path == null) {
            path = "";
        }
        if (path.contains("..")) {
            call.reject("非法路径: " + path);
            return;
        }
        JSArray files = new JSArray();
        try {
            scanDirectory(getContext().getContentResolver(), treeUri, path, files, 0);
            JSObject ret = new JSObject();
            ret.put("files", files);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("扫描目录失败: " + e.getMessage(), e);
        }
    }

    private void scanDirectory(ContentResolver resolver, Uri treeUri, String relativePath, JSArray out, int depth) throws IOException {
        if (depth > 64) {
            return;
        }
        Uri dirUri = buildDocumentUri(treeUri, relativePath);
        String documentId = DocumentsContract.getDocumentId(dirUri);
        Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, documentId);
        try (Cursor cursor = resolver.query(
                childrenUri,
                new String[] {
                        DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                        DocumentsContract.Document.COLUMN_MIME_TYPE
                },
                null, null, null)) {
            if (cursor == null) {
                return;
            }
            while (cursor.moveToNext()) {
                String name = cursor.getString(0);
                if (name == null || name.isEmpty()) {
                    continue;
                }
                String childPath = relativePath.isEmpty() ? name : relativePath + "/" + name;
                String mimeType = cursor.getString(1);
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mimeType)) {
                    try {
                        scanDirectory(resolver, treeUri, childPath, out, depth + 1);
                    } catch (Exception ignored) {
                        // skip unreadable subdirectory
                    }
                } else {
                    out.put(childPath);
                }
            }
        } catch (Exception e) {
            if (depth == 0) {
                throw new IOException("扫描目录失败: " + relativePath, e);
            }
        }
    }

    private Uri requireTreeUri(PluginCall call) {
        String treeUriString = call.getString("treeUri");
        if (treeUriString == null || treeUriString.trim().isEmpty()) {
            call.reject("treeUri 不能为空");
            return null;
        }
        Uri treeUri;
        try {
            treeUri = Uri.parse(treeUriString);
        } catch (Exception e) {
            call.reject("treeUri 格式错误: " + treeUriString, e);
            return null;
        }
        if (!isSupportedTreeUri(treeUri)) {
            call.reject("不支持的目录来源: " + treeUri.getAuthority());
            return null;
        }
        return treeUri;
    }

    private boolean isSupportedTreeUri(Uri uri) {
        return uri != null
                && "content".equals(uri.getScheme())
                && AUTHORITY.equals(uri.getAuthority())
                && DocumentsContract.isTreeUri(uri);
    }

    /**
     * 由 tree document id（形如 primary:Games/demo）加上相对路径生成子文档 URI。
     * documentId 保持原始分段，编码交给 DocumentsContract / Uri.Builder 处理一次。
     */
    private Uri buildDocumentUri(Uri treeUri, String relativePath) {
        String treeDocumentId = DocumentsContract.getTreeDocumentId(treeUri);
        int separator = treeDocumentId.indexOf(':');
        String volumeId = separator >= 0 ? treeDocumentId.substring(0, separator) : treeDocumentId;
        String basePath = separator >= 0 ? treeDocumentId.substring(separator + 1) : "";

        StringBuilder documentId = new StringBuilder(volumeId).append(':');
        if (!basePath.isEmpty()) {
            documentId.append(basePath);
        }
        for (String segment : relativePath.split("/")) {
            if (segment.isEmpty() || ".".equals(segment)) {
                continue;
            }
            documentId.append('/').append(segment);
        }
        return DocumentsContract.buildDocumentUriUsingTree(treeUri, documentId.toString());
    }

    private String getVolumeId(Uri treeUri) {
        String treeDocumentId = DocumentsContract.getTreeDocumentId(treeUri);
        int separator = treeDocumentId.indexOf(':');
        return separator >= 0 ? treeDocumentId.substring(0, separator) : treeDocumentId;
    }

    private String getDisplayName(Uri treeUri) {
        String treeDocumentId = DocumentsContract.getTreeDocumentId(treeUri);
        try (Cursor cursor = getContext().getContentResolver().query(
                DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocumentId),
                new String[] { DocumentsContract.Document.COLUMN_DISPLAY_NAME },
                null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                String name = cursor.getString(0);
                if (name != null && !name.isEmpty()) {
                    return name;
                }
            }
        } catch (Exception ignored) {
            // fall through to last path segment
        }
        int separator = treeDocumentId.indexOf(':');
        String basePath = separator >= 0 ? treeDocumentId.substring(separator + 1) : treeDocumentId;
        int lastSlash = basePath.lastIndexOf('/');
        String name = lastSlash >= 0 ? basePath.substring(lastSlash + 1) : basePath;
        return name.isEmpty() ? getVolumeId(treeUri) : name;
    }

    private void ensureParentDirectory(ContentResolver resolver, Uri treeUri, String path) throws IOException {
        ensureDirectory(resolver, treeUri, getParentPath(path));
    }

    private void ensureDirectory(ContentResolver resolver, Uri treeUri, String path) throws IOException {
        if (path == null || path.isEmpty()) {
            return;
        }
        Uri dirUri = buildDocumentUri(treeUri, path);
        if (documentExists(resolver, dirUri)) {
            return;
        }
        ensureDirectory(resolver, treeUri, getParentPath(path));
        Uri parent = buildDocumentUri(treeUri, getParentPath(path));
        Uri created = DocumentsContract.createDocument(
                resolver, parent, DocumentsContract.Document.MIME_TYPE_DIR, getFileName(path));
        if (created == null) {
            throw new IOException("无法创建目录: " + path);
        }
    }

    private boolean documentExists(ContentResolver resolver, Uri uri) {
        try (Cursor cursor = resolver.query(
                uri,
                new String[] { DocumentsContract.Document.COLUMN_DOCUMENT_ID },
                null, null, null)) {
            return cursor != null && cursor.moveToFirst();
        } catch (Exception e) {
            Log.w(TAG, "查询文档是否存在失败: " + uri, e);
            return false;
        }
    }

    private String getParentPath(String path) {
        int slash = path.lastIndexOf('/');
        return slash >= 0 ? path.substring(0, slash) : "";
    }

    private String getFileName(String path) {
        int slash = path.lastIndexOf('/');
        return slash >= 0 ? path.substring(slash + 1) : path;
    }
}
