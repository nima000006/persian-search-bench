export type RecordEntry = { id: string; label: string }
export type SearchCase = { query: string; expected: string[]; topic: string }
export type Dataset = { records: RecordEntry[]; cases: SearchCase[] }
export type Options = { letters: boolean; joiners: boolean; digits: boolean; marks: boolean }

export const defaults: Options = { letters: true, joiners: true, digits: true, marks: true }

export const fixture: Dataset = {
  records: [
    { id: 'BK-01', label: 'کتاب‌های درسی' }, { id: 'KT-02', label: 'کتری استیل' },
    { id: 'KP-03', label: 'کفش کوه‌پیمایی' }, { id: 'HP-04', label: 'هدفون مدل ۲۰۲۴' },
    { id: 'TV-05', label: 'تلویزیون مدل 2025' }, { id: 'RM-06', label: 'رومیزی گل‌دار' },
    { id: 'GH-07', label: 'گلدان سُفالی' }, { id: 'IN-08', label: 'اینترنت خانگی' },
    { id: 'OM-09', label: 'کلاس آموزش آنلاین' }, { id: 'DR-10', label: 'دفتر یادداشت' },
    { id: 'SM-11', label: 'شماره پشتیبانی ۱۲۳' }, { id: 'KA-12', label: 'کارت هدیه' },
    { id: 'BH-13', label: 'به‌روز رسانی نرم‌افزار' }, { id: 'BZ-14', label: 'بهروز کیانی' },
    { id: 'RT-15', label: 'راهنمای ثبت‌نام' }, { id: 'RF-16', label: 'روغن زیتون' },
  ],
  cases: [
    { query: 'كتاب', expected: ['BK-01'], topic: 'کاف' },
    { query: 'کتري', expected: ['KT-02'], topic: 'ی فارسی' },
    { query: 'كفش', expected: ['KP-03'], topic: 'کاف' },
    { query: 'کوه پیمایی', expected: ['KP-03'], topic: 'نیم‌فاصله' },
    { query: 'کتابهای', expected: ['BK-01'], topic: 'نیم‌فاصله' },
    { query: '۲۰۲۵', expected: ['TV-05'], topic: 'رقم' },
    { query: '2024', expected: ['HP-04'], topic: 'رقم' },
    { query: '١٢٣', expected: ['SM-11'], topic: 'رقم' },
    { query: 'گل دار', expected: ['RM-06'], topic: 'نیم‌فاصله' },
    { query: 'سفالی', expected: ['GH-07'], topic: 'اعراب' },
    { query: 'خانگي', expected: ['IN-08'], topic: 'ی فارسی' },
    { query: 'آموزش', expected: ['OM-09'], topic: 'کنترل' },
    { query: 'یادداشت', expected: ['DR-10'], topic: 'کنترل' },
    { query: 'کارت', expected: ['KA-12'], topic: 'کنترل' },
    { query: 'به‌روز', expected: ['BH-13'], topic: 'تداخل' },
    { query: 'بهروز', expected: ['BZ-14'], topic: 'تداخل' },
    { query: 'ثبت نام', expected: ['RT-15'], topic: 'نیم‌فاصله' },
    { query: 'زيتون', expected: ['RF-16'], topic: 'ی فارسی' },
    { query: 'دوربین چاپگر', expected: [], topic: 'بدون نتیجه' },
    { query: 'کتــــری', expected: ['KT-02'], topic: 'کشیده' },
  ],
}

export function searchKey(value: string, rules?: Options) {
  let key = value.trim().toLowerCase()
  if (!rules) return key
  key = key.normalize('NFC')
  if (rules.letters) key = key.replace(/ي/g, 'ی').replace(/ك/g, 'ک')
  if (rules.digits) key = key.replace(/[۰-۹٠-٩]/g, c => String((c.charCodeAt(0) >= 0x6f0 ? c.charCodeAt(0) - 0x6f0 : c.charCodeAt(0) - 0x660)))
  if (rules.marks) key = key.replace(/[\u0640\u064b-\u0652]/g, '')
  if (rules.joiners) key = key.replace(/[\s\u200c]+/gu, '')
  return key
}

export function match(records: RecordEntry[], query: string, options?: Options) {
  const key = searchKey(query, options)
  return key ? records.filter(record => searchKey(record.label, options).includes(key)).map(record => record.id) : []
}

export function evaluate(dataset: Dataset, options?: Options) {
  return dataset.cases.map(item => {
    const actual = match(dataset.records, item.query, options)
    const missing = item.expected.filter(id => !actual.includes(id))
    const extra = actual.filter(id => !item.expected.includes(id))
    return { ...item, actual, missing, extra, pass: !missing.length && !extra.length }
  })
}

export function parseDataset(raw: string): Dataset {
  const v: unknown = JSON.parse(raw)
  if (typeof v !== 'object' || v === null || !('records' in v) || !('cases' in v)
      || !Array.isArray(v.records) || !Array.isArray(v.cases)
      || !v.records.length || !v.cases.length || v.records.length > 2000 || v.cases.length > 500) throw new Error('schema')
  const ids = new Set<string>()
  const records = v.records.map((r): RecordEntry => {
    if (!r || typeof r.id !== 'string' || !r.id.trim() || r.id.length > 80 || ids.has(r.id)
         || typeof r.label !== 'string' || !r.label.trim() || r.label.length > 2000) throw new Error('record')
    ids.add(r.id)
    return { id: r.id, label: r.label }
  })
  const cases = v.cases.map((c): SearchCase => {
    if (!c || typeof c.query !== 'string' || !c.query.trim() || c.query.length > 300 || !Array.isArray(c.expected)
        || c.expected.some((id: unknown) => typeof id !== 'string' || !ids.has(id))
        || new Set(c.expected).size !== c.expected.length) throw new Error('case')
    return { query: c.query, expected: c.expected, topic: typeof c.topic === 'string' ? c.topic.slice(0, 100) : 'دادهٔ ورودی' }
  })
  return { records, cases }
}
