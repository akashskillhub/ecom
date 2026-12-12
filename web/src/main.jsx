import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './storefront.css'
import App from './App.jsx'
import { Provider } from 'react-redux'
import reduxStore from './redux/store.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={reduxStore}>
      <App />
    </Provider>
  </StrictMode>,
)
