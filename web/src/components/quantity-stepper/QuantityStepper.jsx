import clsx from 'clsx'

function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  readOnly = false,
  id,
  label = 'Quantity',
}) {
  const safeMax = Math.max(min, Number(max) || min)
  const safeValue = Math.min(
    safeMax,
    Math.max(min, Number(value) || min),
  )
  const decreaseDisabled = disabled || safeValue <= min
  const increaseDisabled = disabled || safeValue >= safeMax

  const handleInputChange = (event) => {
    const nextValue = Number.parseInt(event.target.value, 10)

    if (Number.isNaN(nextValue)) {
      onChange(min)
      return
    }

    onChange(Math.min(safeMax, Math.max(min, nextValue)))
  }

  return (
    <div
      className={clsx('input-group store-qty', {
        'opacity-50': disabled,
      })}
    >
      <button
        type="button"
        className="btn btn-outline-secondary"
        onClick={() => onChange(safeValue - 1)}
        disabled={decreaseDisabled}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        −
      </button>
      <input
        id={id}
        type="number"
        className="form-control text-center"
        value={safeValue}
        min={min}
        max={safeMax}
        step="1"
        inputMode="numeric"
        onChange={handleInputChange}
        readOnly={readOnly}
        disabled={disabled}
        aria-label={label}
      />
      <button
        type="button"
        className="btn btn-outline-secondary"
        onClick={() => onChange(safeValue + 1)}
        disabled={increaseDisabled}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        +
      </button>
    </div>
  )
}

export default QuantityStepper
