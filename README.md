# Jjam Stock And Sales

Build a clickable web prototype (desktop-first, responsive) of a "Web-Based Integrated Inventory and Sales Monitoring System" for JJAM Trading General Merchandise, a small trading business that sells janitorial supplies, office supplies, computers and CCTV cameras. Use mock data only. No real backend.



CONTEXT

The store keeps its existing counter POS. This system does NOT replace it. It receives sales data from the POS (manual entry or CSV upload), deducts stock automatically, shows low-stock alerts, and generates sales reports for the owner.



ROLES (login screen with a role selector for the demo)

1. Owner/Admin: full access to inventory, reports, and settings.

2. Cashier: limited access. Can only enter sales and view available stock. Reports and Settings are hidden or locked.



SCREENS

1. Login: username, password, role selector.

2. Dashboard (Owner/Admin): cards for today's sales, items low on stock, items out of stock, and total products. A bar chart of best-selling products and a line chart of sales this month. A "Low Stock Alerts" list.

3. Inventory Management (Owner/Admin): searchable product table with columns for product name, category, stock, low-stock level, and status badge (In Stock / Low / Out of Stock). Add/Edit product modal. Category management. Stock-in form. Inventory history tab.

4. Record Sales: form to add a sale (product, quantity). A "Upload Sales CSV" button with a drag-and-drop area and a preview table. After saving, show a toast: "Stock updated: Sabon 50 → 48" and show a low-stock warning if the threshold is reached. If stock would go negative, show a blocking warning.

5. Reports (Owner/Admin): tabs for Daily, Weekly, Monthly Sales Report (table), Best-selling and Slow-moving Products (chart plus table), and Inventory Status Report. Buttons: "Generate Report", "Download PDF", "Download Excel".

6. Settings (Owner/Admin): set low-stock level per product, manage user accounts.

7. Cashier view: simplified layout showing only Record Sales and View Stock.



DESIGN

Clean, professional business look. Sidebar navigation, a blue/neutral palette, red/yellow/green status badges, clear tables, plenty of white space. Consistent components across screens.



OUT OF SCOPE (do not build)

Online ordering or e-commerce, auto-ordering from suppliers, replacing the POS, multi-branch support.



INTERACTIONS

Role-based navigation works. Saving a sale updates the stock number in the inventory table and the dashboard cards. Charts render from the mock data. Download buttons can show a success toast.



Expected output

A working multi-page prototype with a sidebar and a login screen. Choosing Owner/Admin or Cashier changes which menu items you see.

A dashboard with four summary cards, a best-sellers bar chart, a monthly sales line chart, and a low-stock alert list.

An inventory table with color-coded status badges, plus add/edit product and stock-in forms.

A sales entry screen and a CSV upload preview. Saving a sale visibly reduces the stock and triggers the low-stock or out-of-stock warning.

A reports page with the three sales report periods, the best-selling and slow-moving report, the inventory status report, and PDF/Excel buttons.

A settings screen with per-product low-stock levels and a user list.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://jjam-stock-and-sales.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d6af7384-5361-4d85-9d47-c9e59c98fd3a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
