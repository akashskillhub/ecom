import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useGetSessionQuery } from '../redux/services/customer.service'
import { markCustomerInitialized } from '../redux/slices/customer.slice'

/**
 * Restores the server-side customer session once per page load. The httpOnly
 * cookie is the only credential; a 401 simply means the visitor is a guest.
 */
function CustomerBootstrap() {
  const dispatch = useDispatch()
  const { isSuccess, isError, isFetching } = useGetSessionQuery()

  useEffect(() => {
    if (!isFetching && (isSuccess || isError)) {
      dispatch(markCustomerInitialized())
    }
  }, [dispatch, isError, isFetching, isSuccess])

  return null
}

export default CustomerBootstrap
