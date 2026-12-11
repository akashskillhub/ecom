import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import clsx from 'clsx'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { z } from 'zod'
import { useAdminLoginMutation } from '../../redux/services/auth.service'

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

const API_URL =
  import.meta.env.VITE_NODE_ENV === 'development'
    ? import.meta.env.VITE_LOCAL_API_URL
    : import.meta.env.VITE_LIVE_API_URL

function Login() {
  const [adminLogin, { isLoading, isError, isSuccess, error }] = useAdminLoginMutation()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onTouched',
  })

  const onSubmit = async (values) => {
    try {
      // const { data } = await axios.post(
      //   `${API_URL}/auth/admin/signin`,
      //   values,
      //   { withCredentials: true },
      // )
      await adminLogin(values).unwrap()
      toast.success('Login successful')
      reset()
      navigate('/admin')
    } catch (error) {
      const message =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : 'Unable to login. Please try again.'

      toast.error(message)
    }
  }

  return (
    <main className="flex-grow-1 d-flex align-items-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4 p-md-5">
                <div className="text-center mb-4">
                  <h1 className="h3 fw-bold mb-2">Admin Login</h1>
                  <p className="text-muted mb-0">
                    Sign in to manage your store.
                  </p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label">
                      Email address
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="admin@example.com"
                      className={clsx('form-control', {
                        'is-invalid': errors.email,
                      })}
                      {...register('email')}
                    />
                    {errors.email && (
                      <div className="invalid-feedback">
                        {errors.email.message}
                      </div>
                    )}
                  </div>

                  <div className="mb-4">
                    <label htmlFor="password" className="form-label">
                      Password
                    </label>
                    <input
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className={clsx('form-control', {
                        'is-invalid': errors.password,
                      })}
                      {...register('password')}
                    />
                    {errors.password && (
                      <div className="invalid-feedback">
                        {errors.password.message}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={isLoading}
                  >
                    {isLoading && (
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        aria-hidden="true"
                      ></span>
                    )}
                    {isLoading ? 'Signing in...' : 'Sign in'}
                  </button>
                </form>

                <p className="text-center small mt-4 mb-0">
                  <Link to="/">Back to home</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default Login
