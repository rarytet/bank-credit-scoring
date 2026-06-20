export function FormField({ label, error, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

export function InputField({ label, error, ...props }) {
  return (
    <FormField label={label} error={error}>
      <input className="input-field" {...props} />
    </FormField>
  )
}

export function SelectField({ label, error, options, ...props }) {
  return (
    <FormField label={label} error={error}>
      <select className="select-field" {...props}>
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </FormField>
  )
}
