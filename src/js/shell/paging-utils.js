import { lineType } from '@/js/utils/embedded';

const PREV_LABEL_RE = /^(?:上一页|前一页|前页)(?:\s*[（(][^）)]*[）)])?$/u;
const NEXT_LABEL_RE = /^(?:下一页|后一页|后页)(?:\s*[（(][^）)]*[）)])?$/u;

export function normalizePagingLabel(rawText) {
  return String(rawText || '')
    .trim()
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/^[\s\-◀▶]+/, '')
    .replace(/[\s\-◀▶]+$/, '')
    .trim();
}

function getRawButtonText(item) {
  if (!item) return '';
  if (Array.isArray(item.contents)) {
    return item.contents.join(' ');
  }
  return String(item.content || '');
}

export function classifyPagingButton(item, minValCount = 0) {
  if (
    !item ||
    item.show === false ||
    item.__uiOnly ||
    item.type !== lineType.button ||
    item.disabled ||
    item.accelerator === undefined
  ) {
    return null;
  }
  const valCount = Number(item.valCount ?? 0);
  if (valCount < Number(minValCount || 0)) {
    return null;
  }
  const label = normalizePagingLabel(getRawButtonText(item));
  if (!label) return null;
  if (PREV_LABEL_RE.test(label)) return 'prev';
  if (NEXT_LABEL_RE.test(label)) return 'next';
  return null;
}

function collectPagingButtons(items, minValCount, out) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    if (!item || item.show === false || item.__uiOnly) continue;
    const role = classifyPagingButton(item, minValCount);
    if (role) {
      out[role] = {
        acc: Number(item.accelerator),
        title: String(
          item.title || normalizePagingLabel(getRawButtonText(item)),
        ),
      };
    } else if (
      (item.type === lineType.multiCol || item.type === lineType.inColRows) &&
      Array.isArray(item.columns)
    ) {
      collectPagingButtons(item.columns, minValCount, out);
    }
  }
}

export function detectPassagePaging(
  lines,
  minValCount = 0,
  explicitPaging = null,
) {
  const found = { prev: null, next: null };
  collectPagingButtons(lines, minValCount, found);
  if (!found.prev && !found.next) {
    return {
      active: false,
      prevAcc: null,
      nextAcc: null,
      canPrev: false,
      canNext: false,
      prevTitle: '',
      nextTitle: '',
    };
  }
  const prevAcc = found.prev
    ? found.prev.acc
    : explicitPaging?.prevAcc !== undefined
      ? Number(explicitPaging.prevAcc)
      : null;
  const nextAcc = found.next
    ? found.next.acc
    : explicitPaging?.nextAcc !== undefined
      ? Number(explicitPaging.nextAcc)
      : null;
  const canPrev = found.prev
    ? explicitPaging && typeof explicitPaging.canPrev === 'boolean'
      ? explicitPaging.canPrev
      : true
    : false;
  const canNext = found.next
    ? explicitPaging && typeof explicitPaging.canNext === 'boolean'
      ? explicitPaging.canNext
      : true
    : false;

  return {
    active: true,
    prevAcc,
    nextAcc,
    canPrev,
    canNext,
    prevTitle: found.prev?.title || '',
    nextTitle: found.next?.title || '',
  };
}

function filterColumns(columns, minValCount) {
  let changed = false;
  const kept = [];
  for (const col of columns) {
    if (!col) continue;
    if (classifyPagingButton(col, minValCount)) {
      changed = true;
      continue;
    }
    if (
      (col.type === lineType.multiCol || col.type === lineType.inColRows) &&
      Array.isArray(col.columns)
    ) {
      const sub = filterColumns(col.columns, minValCount);
      if (sub.changed) {
        changed = true;
        if (sub.kept.length > 0) {
          kept.push({ ...col, columns: sub.kept });
        }
        continue;
      }
    }
    kept.push(col);
  }
  return { changed, kept };
}

export function stripInlinePagingLines(lines, minValCount = 0, paging = null) {
  if (!Array.isArray(lines) || !paging?.active) {
    return lines;
  }
  const result = [];
  for (const line of lines) {
    if (!line) continue;
    if (classifyPagingButton(line, minValCount)) {
      continue;
    }
    if (
      (line.type === lineType.multiCol || line.type === lineType.inColRows) &&
      Array.isArray(line.columns)
    ) {
      const filtered = filterColumns(line.columns, minValCount);
      if (filtered.changed) {
        if (filtered.kept.length > 0) {
          result.push({ ...line, columns: filtered.kept });
        }
        continue;
      }
    }
    result.push(line);
  }
  return result;
}

function normalizeActionText(rawText) {
  return String(rawText || '')
    .trim()
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/^[\s\-—·•◆❖▶◀]+/, '')
    .replace(/[\s\-—·•◆❖▶◀:：]+$/, '')
    .trim();
}

function hasSharedBigram(a, b) {
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  if (a.length < 2 || b.length < 2) return false;
  const grams = new Set();
  for (let i = 0; i <= a.length - 2; i += 1) {
    const g = a.slice(i, i + 2);
    if (!/\s/.test(g)) grams.add(g);
  }
  for (let i = 0; i <= b.length - 2; i += 1) {
    const g = b.slice(i, i + 2);
    if (grams.has(g)) return true;
  }
  return false;
}

export function doesPromotedActionMatchButton(action, rawButtonText) {
  if (!action) return false;
  const actLabel = normalizeActionText(action.label);
  if (!actLabel) return true;
  const btnText = normalizeActionText(rawButtonText);
  if (!btnText) return false;
  if (
    action.isExit ||
    actLabel.includes('返回') ||
    actLabel.includes('离开')
  ) {
    return btnText.includes('返回') || btnText.includes('离开');
  }
  return hasSharedBigram(actLabel, btnText);
}

function isPromotedActionButton(item, minValCount, promotedByAcc) {
  if (
    !item ||
    item.show === false ||
    item.__uiOnly ||
    item.type !== lineType.button ||
    item.disabled ||
    item.accelerator === undefined
  ) {
    return false;
  }
  const valCount = Number(item.valCount ?? 0);
  if (valCount < Number(minValCount || 0)) {
    return false;
  }
  const actions = promotedByAcc.get(String(item.accelerator));
  if (!actions || actions.length === 0) {
    return false;
  }
  const rawText = getRawButtonText(item);
  return actions.some((act) => doesPromotedActionMatchButton(act, rawText));
}

function filterPromotedColumns(columns, minValCount, promotedByAcc) {
  let changed = false;
  const kept = [];
  for (const col of columns) {
    if (!col) continue;
    if (isPromotedActionButton(col, minValCount, promotedByAcc)) {
      changed = true;
      continue;
    }
    if (
      (col.type === lineType.multiCol || col.type === lineType.inColRows) &&
      Array.isArray(col.columns)
    ) {
      const sub = filterPromotedColumns(col.columns, minValCount, promotedByAcc);
      if (sub.changed) {
        changed = true;
        if (sub.kept.length > 0) {
          kept.push({ ...col, columns: sub.kept });
        }
        continue;
      }
    }
    kept.push(col);
  }
  return { changed, kept };
}

export function stripPromotedHeaderActions(
  lines,
  minValCount = 0,
  promotedActions = [],
) {
  if (!Array.isArray(lines) || !Array.isArray(promotedActions) || promotedActions.length === 0) {
    return lines;
  }
  const promotedByAcc = new Map();
  for (const act of promotedActions) {
    if (!act || act.acc === undefined || act.acc === null) continue;
    const key = String(act.acc);
    if (!promotedByAcc.has(key)) promotedByAcc.set(key, []);
    promotedByAcc.get(key).push(act);
  }
  if (promotedByAcc.size === 0) {
    return lines;
  }
  let strippedAny = false;
  const result = [];
  for (const line of lines) {
    if (!line) continue;
    if (isPromotedActionButton(line, minValCount, promotedByAcc)) {
      strippedAny = true;
      continue;
    }
    if (
      (line.type === lineType.multiCol || line.type === lineType.inColRows) &&
      Array.isArray(line.columns)
    ) {
      const filtered = filterPromotedColumns(
        line.columns,
        minValCount,
        promotedByAcc,
      );
      if (filtered.changed) {
        strippedAny = true;
        if (filtered.kept.length > 0) {
          result.push({ ...line, columns: filtered.kept });
        }
        continue;
      }
    }
    result.push(line);
  }
  if (strippedAny) {
    while (result.length > 0) {
      const tail = result[result.length - 1];
      if (
        tail &&
        (tail.type === lineType.divider ||
          tail.type === lineType.lineUp ||
          tail.type === lineType.empty)
      ) {
        result.pop();
      } else {
        break;
      }
    }
  }
  return result;
}
