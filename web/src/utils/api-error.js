export const getApiErrorMessage = (error, fallback) => {
  const message = error?.data?.message

  if (typeof message === 'string' && message.trim()) {
    return message
  }

  if (typeof error?.error === 'string' && error.error.trim()) {
    return error.error
  }

  return fallback
}
