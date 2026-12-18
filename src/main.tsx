import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { defaults, evaluate, fixture, parseDataset, searchKey, type Dataset, type Options } from './bench'
import './style.css'

const rules: [keyof Options, string, string][] = [
  ['letters', 'ی و ک فارسی', 'ي ← ی، ك ← ک'],
  ['joiners', 'فاصله و نیم‌فاصله', 'همسان‌سازی با حذف جداکننده‌ها'],
  ['digits', 'رقم‌های فارسی و عربی', '۲۰۲۵ ← 2025'],
  ['marks', 'اعراب و کشیده', 'سُفالی ← سفالی'],
]
type Result = ReturnType<typeof evaluate>[number]

function App() {
  const [options, setOptions] = useState(defaults)
  const [dataset, setDataset] = useState<Dataset>(fixture)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [changedOnly, setChangedOnly] = useState(false)
  const baseline = useMemo(() => evaluate(dataset), [dataset])
  const candidate = useMemo(() => evaluate(dataset, options), [dataset, options])
  const labels = useMemo(() => new Map(dataset.records.map(record => [record.id, record.label])), [dataset])
  const variant = candidate.filter(result => result.pass).length
  const original = baseline.filter(result => result.pass).length
  const misses = candidate.reduce((sum, row) => sum + row.missing.length, 0)
  const extras = candidate.reduce((sum, row) => sum + row.extra.length, 0)
  const indexed = dataset.cases.map((row, i) => ({row, i})).filter(({i}) => !changedOnly ||
     candidate[i].actual.join('\u0000') !== baseline[i].actual.join('\u0000'))
  const metric = (title: string, value: string | number, details: string, modifier = '') => (
    <div className={'metric ' + modifier}><span>{title}</span><strong dir="ltr">{value}</strong><small>{details}</small></div>
  )
  const list = (ids: string[]) => ids.length ? ids.map(id => (
    <span className="chip" key={id}><bdi>{labels.get(id)}</bdi> <small dir="ltr">{id}</small></span>
  )) : <span className="muted">بدون نتیجه</span>
  const results = (row: Result) => (
    <><span className={row.pass ? 'status good' : 'status bad'}>{row.pass ? '✓ مطابق انتظار' : '✕ مغایرت'}</span>
    <div className="chips">{list(row.actual)}</div>
    {!row.pass && <small className="delta">{row.missing.length} جاافتاده، {row.extra.length} اضافه</small>}</>
  )
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(fixture, null, 2)], {type:'application/json'}))
    const link = document.createElement('a')
    link.href = url
    link.download = 'persian-search-fixture.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <main className="shell">
    <header className="hero">
      <div className="eyebrow"><span className="dot"></span> آزمونگاه جست‌وجو <span className="sep">/</span> نسخهٔ آزمایشی آفلاین</div>
      <h1 lang="en" dir="ltr">Persian Search <em>Bench</em></h1>
      <p>ببین کدام ورودی فارسی در جست‌وجو گم می‌شود و کدام قاعده نتیجهٔ اشتباه اضافه می‌کند.</p>
      <div className="hero-foot"><span>مقایسهٔ دقیق شناسه‌ها</span><span>بدون آپلود یا تغییر متن اصلی</span></div>
    </header>
    <section className="overview" aria-label="خلاصهٔ نتایج" aria-live="polite">
      {metric('پایه', original + ' / ' + baseline.length, 'تطابق زیررشته‌ای ساده')}
      {metric('پیشنهادی', variant + ' / ' + candidate.length, 'با قاعده‌های انتخاب‌شده', 'accent')}
      {metric('نتیجهٔ جاافتاده', misses, 'شناسه‌های مورد انتظار که پیدا نشدند')}
      {metric('نتیجهٔ اضافه', extras, 'شناسه‌هایی که نباید برگردند')}
    </section>
    <section className="panel settings" aria-labelledby="rules-heading">
      <div className="section-title"><span>۰۱ / قاعده‌ها</span><h2 id="rules-heading">جست‌وجوی پیشنهادی را تنظیم کن</h2></div>
      <div className="rules">{rules.map(([field, label, tip]) => <label key={field} className="rule">
        <input type="checkbox" checked={options[field]} onChange={event => setOptions({...options, [field]: event.target.checked})} />
        <span><strong>{label}</strong><small>{tip}</small></span>
      </label>)}</div>
      <p className="callout">نکته: حذف نیم‌فاصله ممکن است «به‌روز» و نام «بهروز» را یکسان کند. نتیجهٔ اضافه هم خطاست، حتی وقتی مورد درست پیدا شده.</p>
    </section>
    <section className="panel comparison" aria-labelledby="cases-heading">
      <div className="results-head"><div className="section-title"><span>۰۲ / مقایسه</span><h2 id="cases-heading">نتیجهٔ هر آزمون</h2></div>
      <label className="filter"><input type="checkbox" checked={changedOnly} onChange={e => setChangedOnly(e.target.checked)} /> فقط نتیجه‌های تغییرکرده</label></div>
      <p className="caption">داده: <bdi>{name || 'نمونهٔ ساختگی'}</bdi> · {indexed.length} از {dataset.cases.length} آزمون</p>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="جدول مقایسهٔ جست‌وجو">
        <table>
          <thead><tr><th scope="col">عبارت آزمون</th><th scope="col">انتظار</th><th scope="col">پایه</th><th scope="col">پیشنهادی</th></tr></thead>
          <tbody>{indexed.map(({ row, i }) => <tr key={i}>
            <th scope="row"><small className="topic">{row.topic}</small><bdi>{row.query}</bdi>
            <small className="normalized">کلید: <bdi>{searchKey(row.query, options) || '—'}</bdi></small></th>
            <td><div className="chips">{list(row.expected)}</div></td>
            <td>{results(baseline[i])}</td><td>{results(candidate[i])}</td>
          </tr>)}</tbody>
        </table>
        {!indexed.length && <p className="empty">با تنظیم فعلی، نتیجهٔ هیچ آزمونی تغییر نکرد.</p>}
      </div>
    </section>
    <section className="panel import" aria-labelledby="import-heading">
      <div className="section-title"><span>۰۳ / دادهٔ خودت</span><h2 id="import-heading">آزمون‌هایت را اضافه کن</h2></div>
      <p>الگوی JSON را بگیر و شناسه، عنوان، عبارت جست‌وجو و نتیجه‌های موردانتظار را وارد کن. فایل در همین مرورگر خوانده می‌شود و به جایی ارسال نمی‌شود.</p>
      <div className="buttons">
        <button type="button" onClick={download}>دریافت الگوی JSON</button>
        <label className="file">انتخاب فایل JSON<input type="file" accept=".json,application/json" onChange={async event => {
          const picked = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (!picked) return
          try {
            if (picked.size > 1_000_000) throw new Error('size')
            const parsed = parseDataset(await picked.text())
            setDataset(parsed); setName(picked.name); setError(''); setChangedOnly(false)
          } catch { setError('فایل خوانده نشد. ساختار نمونه، شناسه‌ها و سقف یک مگابایت را بررسی کن.') }
        }}/></label>
        {name && <button type="button" onClick={() => {setDataset(fixture); setName(''); setError(''); setChangedOnly(false)}}>بازگشت به نمونه</button>}
      </div>
      {error && <p role="alert" className="import-error">{error}</p>}
    </section>
    <footer>این نسخه رفتار یک جست‌وجوی زیررشته‌ای محلی را می‌سنجد؛ به موتور جست‌وجو یا بازار واقعی متصل نیست.</footer>
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
