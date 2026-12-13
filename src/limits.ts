// Match the collection validator's UTF-16 string length, including pasted text.
export const maxFieldLength = 8192
export const maxWarrantyRows = 100

// A saved record also has an ID and metadata. Check only editable fields.
export function lengthIssue<T extends Record<string, string>>(values: T, template: T = values) {
  for (const field of Object.keys(template) as (keyof T)[]) {
    if (values[field].length > maxFieldLength) {
      return { field, message: `Shorten this field to ${maxFieldLength.toLocaleString('en-US')} characters or fewer. Some symbols count as two.` }
    }
  }
}
