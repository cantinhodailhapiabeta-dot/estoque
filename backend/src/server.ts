import express from "express"
import cors from "cors"
import helmet from "helmet"
import morgan from "morgan"
import rateLimit from "express-rate-limit"
import path from "path"
import dotenv from "dotenv"

dotenv.config()

const app = express()

app.use(helmet())
app.use(cors({ origin: true, credentials: true }))
app.use(morgan("dev"))
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }))
app.use(express.json({ limit: "50mb" }))
app.use(express.urlencoded({ extended: true, limit: "50mb" }))
app.use("/uploads", express.static(path.join(__dirname, "../uploads")))

import authRoutes from "./routes/authRoutes"
import productRoutes from "./routes/productRoutes"
import supplierRoutes from "./routes/supplierRoutes"
import stockEntryRoutes from "./routes/stockEntryRoutes"
import stockLossRoutes from "./routes/stockLossRoutes"
import dishRoutes from "./routes/dishRoutes"
import productionRoutes from "./routes/productionRoutes"
import inventoryRoutes from "./routes/inventoryRoutes"
import checklistRoutes from "./routes/checklistRoutes"
import dashboardRoutes from "./routes/dashboardRoutes"
import reportRoutes from "./routes/reportRoutes"
import userRoutes from "./routes/userRoutes"
import auditRoutes from "./routes/auditRoutes"

app.use("/api/auth", authRoutes)
app.use("/api/products", productRoutes)
app.use("/api/suppliers", supplierRoutes)
app.use("/api/stock-entries", stockEntryRoutes)
app.use("/api/stock-losses", stockLossRoutes)
app.use("/api/dishes", dishRoutes)
app.use("/api/productions", productionRoutes)
app.use("/api/inventories", inventoryRoutes)
app.use("/api/checklists", checklistRoutes)
app.use("/api/dashboard", dashboardRoutes)
app.use("/api/reports", reportRoutes)
app.use("/api/users", userRoutes)
app.use("/api/audit", auditRoutes)

app.use((err: any, req: any, res: any, next: any) => {
  console.error(err.stack)
  res.status(500).json({ error: "Erro interno do servidor" })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`))
