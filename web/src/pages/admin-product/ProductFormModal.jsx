import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'react-toastify'
import { z } from 'zod'
import {
  useCreateProductMutation,
  useModifyProductMutation,
} from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'

const GENDERS = ['Male', 'Female']

const productFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  hero: z.custom(
    (value) =>
      (value instanceof File && value.type.startsWith('image/')) ||
      (typeof value === 'string' && value.trim().length > 0),
    'Product image is required',
  ),
  price: z
    .number({ message: 'Price is required' })
    .int('Price must be a whole number')
    .positive('Price must be greater than 0'),
  size: z.string().trim().min(1, 'Size is required'),
  color: z.string().trim().min(1, 'Color is required'),
  gender: z.enum(GENDERS, { message: 'Gender is required' }),
  stock: z
    .number({ message: 'Stock is required' })
    .int('Stock must be a whole number')
    .min(0, 'Stock cannot be negative'),
  category: z.string().trim().min(1, 'Category is required'),
  material: z.string().trim().min(1, 'Material is required'),
  brand: z.string().trim().min(1, 'Brand is required'),
})

const getEmptyProductValues = () => ({
  name: '',
  hero: null,
  price: '',
  size: '',
  color: '',
  gender: '',
  stock: '',
  category: '',
  material: '',
  brand: '',
})

const getProductFormValues = (product) => ({
  name: product.name ?? '',
  hero: product.images ?? '',
  price: product.price ?? '',
  size: product.size ?? '',
  color: product.color ?? '',
  gender:
    GENDERS.find(
      (gender) =>
        gender.toLowerCase() ===
        String(product.gender ?? '').trim().toLowerCase(),
    ) ?? '',
  stock: product.stock ?? '',
  category: product.category ?? '',
  material: product.material ?? '',
  brand: product.brand ?? '',
})

const ProductFormModal = forwardRef(function ProductFormModal(_props, ref) {
  const modalRef = useRef(null)
  const modalInstanceRef = useRef(null)
  const fileInputRef = useRef(null)
  const submittingRef = useRef(false)

  const [mode, setMode] = useState('create')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation()
  const [modifyProduct, { isLoading: isUpdating }] = useModifyProductMutation()

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productFormSchema),
    defaultValues: getEmptyProductValues(),
    mode: 'onTouched',
  })

  const heroValue = useWatch({ control, name: 'hero' })
  const isBusy = isCreating || isUpdating || isSubmitting

  useEffect(() => {
    if (!(heroValue instanceof File)) {
      setPreviewUrl(typeof heroValue === 'string' ? heroValue : '')
      return undefined
    }

    const objectUrl = URL.createObjectURL(heroValue)
    setPreviewUrl(objectUrl)

    return () => URL.revokeObjectURL(objectUrl)
  }, [heroValue])

  useEffect(() => {
    const modalElement = modalRef.current

    if (!modalElement || !window.bootstrap) {
      return undefined
    }

    const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement)
    modalInstanceRef.current = modal

    const handleHidden = () => {
      submittingRef.current = false
      reset(getEmptyProductValues())
      setMode('create')
      setSelectedProduct(null)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }

    modalElement.addEventListener('hidden.bs.modal', handleHidden)

    return () => {
      modalElement.removeEventListener('hidden.bs.modal', handleHidden)
      modal.dispose()

      if (modalInstanceRef.current === modal) {
        modalInstanceRef.current = null
      }
    }
  }, [reset])

  const getModal = () => {
    if (!modalInstanceRef.current && modalRef.current && window.bootstrap) {
      modalInstanceRef.current = window.bootstrap.Modal.getOrCreateInstance(
        modalRef.current,
      )
    }

    return modalInstanceRef.current
  }

  const openCreate = () => {
    submittingRef.current = false
    reset(getEmptyProductValues())
    setMode('create')
    setSelectedProduct(null)
    setPreviewUrl('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    getModal()?.show()
  }

  const openEdit = (product) => {
    if (!product) {
      return
    }

    submittingRef.current = false
    reset(getProductFormValues(product))
    setMode('edit')
    setSelectedProduct(product)
    setPreviewUrl(product.images ?? '')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    getModal()?.show()
  }

  useImperativeHandle(ref, () => ({ openCreate, openEdit }))

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null
    const fallbackImage =
      mode === 'edit' ? selectedProduct?.images ?? '' : null

    if (!file) {
      setValue('hero', fallbackImage)
      return
    }

    if (!file.type.startsWith('image/')) {
      event.target.value = ''
      setValue('hero', fallbackImage)
      setError('hero', {
        type: 'manual',
        message: 'Please select a valid image file',
      })
      return
    }

    clearErrors('hero')
    setValue('hero', file, { shouldValidate: true, shouldDirty: true })
  }

  const onSubmit = async (values) => {
    if (submittingRef.current) {
      return
    }

    submittingRef.current = true
    let succeeded = false

    try {
      const formData = new FormData()

      formData.append('name', values.name.trim())
      if (values.hero instanceof File) {
        formData.append('hero', values.hero)
      }
      formData.append('price', String(values.price))
      formData.append('size', values.size.trim())
      formData.append('color', values.color.trim())
      formData.append('gender', values.gender)
      formData.append('stock', String(values.stock))
      formData.append('category', values.category.trim())
      formData.append('material', values.material.trim())
      formData.append('brand', values.brand.trim())

      if (mode === 'edit') {
        await modifyProduct({ id: selectedProduct.id, formData }).unwrap()
        toast.success('Product updated successfully.')
      } else {
        await createProduct(formData).unwrap()
        toast.success('Product created successfully.')
      }

      succeeded = true
      getModal()?.hide()
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          mode === 'edit'
            ? 'Unable to update product. Please try again.'
            : 'Unable to create product. Please try again.',
        ),
      )
    } finally {
      if (!succeeded) {
        submittingRef.current = false
      }
    }
  }

  const submitLabel = mode === 'edit' ? 'Update Product' : 'Create Product'
  const busyLabel = mode === 'edit' ? 'Updating...' : 'Creating...'

  return (
    <div
      className="modal fade"
      id="productFormModal"
      tabIndex={-1}
      aria-labelledby="product-form-modal-title"
      aria-hidden="true"
      ref={modalRef}
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5" id="product-form-modal-title">
              {mode === 'edit' ? 'Edit Product' : 'Add New Product'}
            </h2>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              disabled={isBusy}
            ></button>
          </div>

          <div className="modal-body">
            <form
              id="product-form"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
            >
              <div className="row g-3">
                <div className="col-12">
                  <label htmlFor="product-name" className="form-label">
                    Name
                  </label>
                  <input
                    id="product-name"
                    type="text"
                    required
                    placeholder="e.g. Classic Cotton T-Shirt"
                    className={clsx('form-control', {
                      'is-invalid': errors.name,
                    })}
                    {...register('name')}
                  />
                  {errors.name && (
                    <div className="invalid-feedback">
                      {errors.name.message}
                    </div>
                  )}
                </div>

                <div className="col-12">
                  <label htmlFor="product-hero" className="form-label">
                    Product image
                  </label>
                  <input
                    ref={fileInputRef}
                    id="product-hero"
                    type="file"
                    required={mode === 'create'}
                    accept="image/*"
                    aria-describedby="product-hero-help"
                    className={clsx('form-control', {
                      'is-invalid': errors.hero,
                    })}
                    onChange={handleImageChange}
                  />
                  {errors.hero && (
                    <div className="invalid-feedback">
                      {errors.hero.message}
                    </div>
                  )}
                  <div id="product-hero-help" className="form-text">
                    {mode === 'edit'
                      ? 'Upload a new image to replace the current one, or leave this empty to keep it.'
                      : 'Choose an image file (PNG, JPG, or WEBP).'}
                  </div>

                  <div
                    className="ratio ratio-1x1 rounded border bg-light overflow-hidden mt-3"
                    style={{ maxWidth: '160px' }}
                  >
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Product image preview"
                        className="object-fit-cover"
                      />
                    ) : (
                      <div className="d-flex h-100 w-100 align-items-center justify-content-center text-muted small">
                        No image selected
                      </div>
                    )}
                  </div>
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-price" className="form-label">
                    Price
                  </label>
                  <input
                    id="product-price"
                    type="number"
                    required
                    min="1"
                    step="1"
                    inputMode="numeric"
                    placeholder="0"
                    className={clsx('form-control', {
                      'is-invalid': errors.price,
                    })}
                    {...register('price', { valueAsNumber: true })}
                  />
                  {errors.price && (
                    <div className="invalid-feedback">
                      {errors.price.message}
                    </div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-stock" className="form-label">
                    Stock
                  </label>
                  <input
                    id="product-stock"
                    type="number"
                    required
                    min="0"
                    step="1"
                    inputMode="numeric"
                    placeholder="0"
                    className={clsx('form-control', {
                      'is-invalid': errors.stock,
                    })}
                    {...register('stock', { valueAsNumber: true })}
                  />
                  {errors.stock && (
                    <div className="invalid-feedback">
                      {errors.stock.message}
                    </div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-size" className="form-label">
                    Size
                  </label>
                  <input
                    id="product-size"
                    type="text"
                    required
                    placeholder="e.g. M, L, XL"
                    className={clsx('form-control', {
                      'is-invalid': errors.size,
                    })}
                    {...register('size')}
                  />
                  {errors.size && (
                    <div className="invalid-feedback">
                      {errors.size.message}
                    </div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-color" className="form-label">
                    Color
                  </label>
                  <input
                    id="product-color"
                    type="text"
                    required
                    placeholder="e.g. Navy blue"
                    className={clsx('form-control', {
                      'is-invalid': errors.color,
                    })}
                    {...register('color')}
                  />
                  {errors.color && (
                    <div className="invalid-feedback">
                      {errors.color.message}
                    </div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-gender" className="form-label">
                    Gender
                  </label>
                  <select
                    id="product-gender"
                    required
                    className={clsx('form-select', {
                      'is-invalid': errors.gender,
                    })}
                    {...register('gender')}
                  >
                    <option value="">Select gender</option>
                    {GENDERS.map((gender) => (
                      <option key={gender} value={gender}>
                        {gender}
                      </option>
                    ))}
                  </select>
                  {errors.gender && (
                    <div className="invalid-feedback">
                      {errors.gender.message}
                    </div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-category" className="form-label">
                    Category
                  </label>
                  <input
                    id="product-category"
                    type="text"
                    required
                    placeholder="e.g. Clothing"
                    className={clsx('form-control', {
                      'is-invalid': errors.category,
                    })}
                    {...register('category')}
                  />
                  {errors.category && (
                    <div className="invalid-feedback">
                      {errors.category.message}
                    </div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-material" className="form-label">
                    Material
                  </label>
                  <input
                    id="product-material"
                    type="text"
                    required
                    placeholder="e.g. Cotton"
                    className={clsx('form-control', {
                      'is-invalid': errors.material,
                    })}
                    {...register('material')}
                  />
                  {errors.material && (
                    <div className="invalid-feedback">
                      {errors.material.message}
                    </div>
                  )}
                </div>

                <div className="col-sm-6">
                  <label htmlFor="product-brand" className="form-label">
                    Brand
                  </label>
                  <input
                    id="product-brand"
                    type="text"
                    required
                    placeholder="e.g. Brand name"
                    className={clsx('form-control', {
                      'is-invalid': errors.brand,
                    })}
                    {...register('brand')}
                  />
                  {errors.brand && (
                    <div className="invalid-feedback">
                      {errors.brand.message}
                    </div>
                  )}
                </div>
              </div>
            </form>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              data-bs-dismiss="modal"
              disabled={isBusy}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-form"
              className="btn btn-primary"
              disabled={isBusy}
              aria-busy={isBusy}
            >
              {isBusy && (
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                ></span>
              )}
              {isBusy ? busyLabel : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
})

ProductFormModal.displayName = 'ProductFormModal'

export default ProductFormModal
