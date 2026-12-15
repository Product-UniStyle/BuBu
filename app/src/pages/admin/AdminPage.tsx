import { useState } from 'react'
import { Link } from 'react-router-dom'
import './admin.css'
import { useAdmin } from './AdminContext'
import AdminLoginPage from './AdminLoginPage'
import CategoriesTab from './CategoriesTab'
import CouponsTab from './CouponsTab'
import InventoryTab from './InventoryTab'
import OrdersTab from './OrdersTab'
import ProductsTab from './ProductsTab'
import UsersTab from './UsersTab'

const ADMIN_ONLY = new Set(['coupons', 'staff'])

export default function AdminPage() {
  const { staff, loading, signOut } = useAdmin()
  const [tab, setTab] = useState('products')

  if (loading) return <div className="wrap page-title"><p className="hint">Checking staff session…</p></div>
  if (!staff) return <AdminLoginPage />

  const tabs: [string, string][] = [
    ['products', 'Products'],
    ['categories', 'Categories'],
    ['inventory', 'Inventory'],
    ['orders', 'Orders'],
    ...(staff.role === 'admin' ? [['coupons', 'Coupons'], ['staff', 'Staff']] as [string, string][] : []),
  ]
  const allowed = staff.role === 'admin' || !ADMIN_ONLY.has(tab)

  return (
    <div className="wrap admin">
      <div className="admin-top">
        <div>
          <h1>BUBU admin</h1>
          <p className="hint">{staff.name} · {staff.role}</p>
        </div>
        <div className="admin-actions">
          <Link className="btn ghost" to="/">View store</Link>
          <button className="btn ghost" onClick={signOut}>Sign out</button>
        </div>
      </div>

      <div className="admin-tabs" role="tablist">
        {tabs.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : undefined} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {!allowed ? (
        <div className="panel"><b>You do not have access to this screen.</b><p className="hint">Ask an admin for the coupons or staff area.</p></div>
      ) : tab === 'products' ? (
        <ProductsTab />
      ) : tab === 'categories' ? (
        <CategoriesTab />
      ) : tab === 'inventory' ? (
        <InventoryTab />
      ) : tab === 'orders' ? (
        <OrdersTab />
      ) : tab === 'coupons' ? (
        <CouponsTab />
      ) : (
        <UsersTab />
      )}
    </div>
  )
}
