export function cleanValue(value) {
  if (value && typeof value === 'object' && typeof value.toNumber === 'function') return value.toNumber();
  if (Array.isArray(value)) return value.map(cleanValue);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = cleanValue(v);
    return out;
  }
  return value;
}

export function nodeToObject(node) {
  if (!node) return null;
  return {
    id: node.elementId,
    labels: node.labels,
    ...cleanValue(node.properties)
  };
}

export function relToObject(rel) {
  if (!rel) return null;
  return {
    id: rel.elementId,
    type: rel.type,
    start: rel.startNodeElementId,
    end: rel.endNodeElementId,
    ...cleanValue(rel.properties)
  };
}

export function recordsToObjects(records, key = 'n') {
  return records.map((record) => nodeToObject(record.get(key)));
}

export async function runQuery(cypher, params = {}) {
  const { getSession } = await import('../config/neo4j.js');
  const session = getSession();
  try {
    const result = await session.run(cypher, params);
    return result;
  } finally {
    await session.close();
  }
}
