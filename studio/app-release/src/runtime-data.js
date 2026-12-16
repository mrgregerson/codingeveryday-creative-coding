export function makeRuntimeData(project, deliver, chart) {
  const pairs = new Map(project.data.pairs.map(({ key, value }) => [key, value]));
  const tables = new Map(project.data.tables.map(({ name, columns, rows }) => [name, {
    columns: new Set(columns),
    nextId: rows.length + 1,
    records: Array.from(rows, (row, index) => ({
      id: index + 1, ...Object.fromEntries(columns.map((key, i) => [key, row[i]]))
    }))
  }]));
  function table(name) {
    name = String(name).trim();
    if (!name || name.length > dataLimits.name) throw new Error('Enter a valid table name.');
    if (!tables.has(name)) {
      if (tables.size >= dataLimits.tables) throw new Error('Too many tables.');
      tables.set(name, { columns: new Set(), nextId: 1, records: [] });
    }
    return tables.get(name);
  }
  function requireRecord(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Expected a data record.');
    return record;
  }
  return {
    getColumn(name, column) {
      const source = tables.get(String(name));
      if (!source?.columns.has(column)) throw new Error('Choose an existing local table and column.');
      return source.records.map(record => Object.hasOwn(record, column) ? record[column] : undefined);
    },
    setKeyValue(key, value, callback) {
      key = String(key);
      if (!key || key.length > dataLimits.name || (!pairs.has(key) && pairs.size >= dataLimits.pairs)) {
        throw new Error('Use a valid key and keep the project within the key/value limit.');
      }
      pairs.set(key, value);
      deliver(callback);
    },
    getKeyValue(key, callback) { deliver(callback, pairs.get(String(key))); },
    createRecord(name, record, callback) {
      const source = table(name);
      if (source.records.length >= dataLimits.rows) throw new Error('The table is full.');
      const entry = { ...requireRecord(record), id: source.nextId++ };
      for (const column of Object.keys(entry)) source.columns.add(column);
      source.records.push(entry);
      deliver(callback, entry);
    },
    readRecords(name, terms, callback) {
      const filters = Object.entries(requireRecord(terms));
      deliver(callback, table(name).records.filter(record =>
        filters.every(([key, value]) => Object.hasOwn(record, key) && record[key] === value)));
    },
    updateRecord(name, record, callback) {
      const source = table(name);
      const index = source.records.findIndex(row => row.id === requireRecord(record).id);
      const success = index !== -1;
      if (success) {
        source.records[index] = { ...source.records[index], ...record };
        for (const column of Object.keys(record)) source.columns.add(column);
      }
      deliver(callback, success ? source.records[index] : record, success);
    },
    deleteRecord(name, record, callback) {
      const source = table(name);
      const id = requireRecord(record).id;
      const index = source.records.findIndex(row => row.id === id);
      if (index !== -1) source.records.splice(index, 1);
      deliver(callback, index !== -1);
    },
    getUserId() { return project.id; },
    drawChart(id, type, data, options) {
      chart(id, type, data, options);
    },
    drawChartFromRecords(id, type, name, columns, options) {
      if (!Array.isArray(columns)) throw new Error('List the chart columns in an array.');
      chart(id, type, [columns, ...table(name).records.map(record =>
        columns.map(column => Object.hasOwn(record, column) ? record[column] : undefined))], options);
    }
  };
}
