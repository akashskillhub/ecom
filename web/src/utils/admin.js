const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const capitalize = (value) =>
  String(value).charAt(0).toUpperCase() + String(value).slice(1)

export const formatDate = (value) => {
  if (!value) {
    return '—'
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

export const formatDateTime = (value) => {
  if (!value) {
    return '—'
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

const USER_STATUS_META = {
  active: { label: 'Active', className: 'text-bg-success' },
  blocked: { label: 'Blocked', className: 'text-bg-danger' },
}

export const getUserStatusMeta = (status) =>
  USER_STATUS_META[status] ?? {
    label: status ? capitalize(status) : 'Unknown',
    className: 'text-bg-secondary',
  }

const ORDER_STATUS_META = {
  placed: { label: 'Placed', className: 'text-bg-primary' },
  processing: { label: 'Processing', className: 'text-bg-info' },
  shipped: { label: 'Shipped', className: 'text-bg-warning' },
  delivered: { label: 'Delivered', className: 'text-bg-success' },
  cancelled: { label: 'Cancelled', className: 'text-bg-danger' },
}

export const getOrderStatusMeta = (status) =>
  ORDER_STATUS_META[status] ?? {
    label: status ? capitalize(status) : 'Unknown',
    className: 'text-bg-secondary',
  }

const PAYMENT_STATUS_META = {
  paid: { label: 'Paid', className: 'text-bg-success' },
  unpaid: { label: 'Unpaid', className: 'text-bg-warning' },
  pending: { label: 'Pending', className: 'text-bg-warning' },
  refunded: { label: 'Refunded', className: 'text-bg-secondary' },
  failed: { label: 'Failed', className: 'text-bg-danger' },
}

export const getPaymentStatusMeta = (status) =>
  PAYMENT_STATUS_META[status] ?? {
    label: 'Not recorded',
    className: 'text-bg-secondary',
  }
