import { Buffer } from 'node:buffer'

export function table(
  name = 'Оплата в',
  amount = '-1 234.56 ₽',
  time = '14:20',
) {
  return [
    ['Договор 000000'],
    ['Дата и время', 'Дата списания', 'Сумма в валюте', 'Сумма операции', 'Описание операции', 'Номер карты'],
    ['операции', '', 'операции', 'в валюте карты'],
    ['18.12.2024', '19.12.2024', '-12.34 USD', amount, name, '1234'],
    [time, '09:15', '', '', 'магазине'],
    ['', '', '', '', 'телефон 000000'],
  ]
}

export function layout(rows: string[][]) {
  return rows.flatMap((line, i) => line.map((str, j) => ({
    str,
    transform: [1, 0, 0, 1, [20, 120, 220, 350, 475, 635][j]!, 750 - i * 15],
    width: str.length * 5,
  })))
}

/** ASCII PDF with a synthetic ToUnicode map. No embedded statement or font files. */
export function samplePdf(count = 1, rows = table()) {
  const chars = [' ']
  const encode = (str: string) => Array.from(str, (char) => {
    if (!chars.includes(char))
      chars.push(char)

    return (32 + chars.indexOf(char)).toString(16)
  }).join('')
  const draw = (rows: string[][]) => layout(rows).filter(item => item.str).map(item =>
    `BT /F 8 Tf ${item.transform.slice(4).join(' ')} Td <${encode(item.str)}> Tj ET`).join('\n')
  const content = draw(rows)
  const totals = draw([['Пополнения: 0 ₽'], [`Расходы: ${(1234.56 * count).toFixed(2).replace('.', ',')} ₽`]])
  const map = chars.map((char, i) => `<${(32 + i).toString(16)}> <${char.charCodeAt(0).toString(16).padStart(4, '0')}>`).join('\n')
  const stream = (text: string) => `<< /Length ${text.length} >>\nstream\n${text}\nendstream`
  const pages = Array.from({ length: count + 1 }, (_, index) =>
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 750 800] /Resources << /Font << /F 3 0 R >> >> /Contents ${index === count ? 5 : 4} 0 R >>`)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${7 + index} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /ToUnicode 6 0 R >>',
    stream(content),
    stream(totals),
    stream(`begincmap\n1 begincodespacerange\n<00> <ff>\nendcodespacerange\n${chars.length} beginbfchar\n${map}\nendbfchar\nendcmap`),
    ...pages,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((obj, i) => {
    const start = pdf.length
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`

    return `${String(start).padStart(10, '0')} 00000 n \n`
  })

  return Buffer.from(`${pdf}xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join('')}trailer\n<< /Root 1 0 R /Size ${objects.length + 1} >>\nstartxref\n${pdf.length}\n%%EOF`)
}
