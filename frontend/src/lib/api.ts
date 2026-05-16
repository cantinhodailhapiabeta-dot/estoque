import axios from "axios"

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api",
})

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token")
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      window.location.href = "/login"
    }
    return Promise.reject(error)
  }
)

export default api

export const authApi = api
export const productApi = api
export const supplierApi = api
export const stockEntryApi = api
export const stockLossApi = api
export const dishApi = api
export const productionApi = api
export const inventoryApi = api
export const checklistApi = api
export const dashboardApi = api
export const reportApi = api
export const userApi = api
export const auditApi = api
