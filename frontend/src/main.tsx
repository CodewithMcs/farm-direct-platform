import '@fontsource-variable/plus-jakarta-sans/wght.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { AppProviders } from './hooks'
import './styles/base.css'
import './styles/shop.css'
import './styles/dashboard.css'

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false, refetchOnWindowFocus: false } } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter><AppProviders><App /></AppProviders></BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
