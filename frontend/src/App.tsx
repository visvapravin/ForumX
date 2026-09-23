import './App.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { appRouter } from './routes/appRouter'
import { env } from './config/env'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 0,
      refetchOnMount: true,
    },
  },
})

const App = () => (
  <GoogleOAuthProvider clientId={env.googleClientId}>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={appRouter} />
    </QueryClientProvider>
  </GoogleOAuthProvider>
)

export default App
