// CSRF tokens live in memory only: never localStorage/sessionStorage.
// The web app authenticates with an httpOnly cookie, so this token is the
// double-submit value required for cookie-authenticated mutations.
let csrfToken = null

export const setCustomerCsrfToken = (value) => {
  csrfToken = typeof value === 'string' && value ? value : null
}

export const getCustomerCsrfToken = () => csrfToken

export const clearCustomerCsrfToken = () => {
  csrfToken = null
}
