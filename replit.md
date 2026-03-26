# Mena Wallet

## Overview

تطبيق موبايل لإدارة المعاملات المالية لشركة MENA Express. يعمل على iOS وAndroid.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Mobile**: Expo + Expo Router (file-based routing)
- **Build**: esbuild (CJS bundle)

## User Accounts (Secret - Not in App)

- **معتز الورفلي**: PIN = `MU@2025` (role: sender - يضيف القيم)
- **سلوان عباس**: PIN = `SA@2025` (role: receiver - يستلم ويؤكد)
- **ريان عباس**: PIN = `RA@2025` (role: receiver - يستلم ويؤكد)

## Features

- تسجيل دخول بالرمز السري
- معتز يضيف قيم لسلوان وريان تلقائياً
- إشعارات فورية عند إضافة قيمة
- صوت تنبيه عند وصول الإشعار (للمستقبلين)
- تأكيد الاستلام من أي واحد منهما
- سجل كامل للمعاملات مع بحث وفلترة
- تقرير مالي شامل
- تزامن تلقائي كل 15 ثانية

## Structure

```text
artifacts/
  api-server/      # Express API server
  mena-wallet/     # Expo mobile app
    app/
      index.tsx           # Login screen
      (tabs)/
        index.tsx         # Home screen
        transactions.tsx  # Transactions list
        notifications.tsx # Notifications
        reports.tsx       # Financial reports
      add-transaction.tsx # Add new transaction (Muataz only)
      transaction/[id].tsx # Transaction details
    context/
      AppContext.tsx       # Global state & API calls
    constants/
      colors.ts           # Theme colors
lib/
  api-spec/       # OpenAPI spec
  api-client-react/ # Generated React Query hooks
  api-zod/        # Generated Zod schemas
  db/             # Drizzle ORM schema + DB connection
```

## Database Tables

- `transactions` - المعاملات المالية
- `notifications` - الإشعارات للمستخدمين

## API Endpoints

- `POST /api/auth/login` - تسجيل الدخول برمز PIN
- `GET /api/transactions` - قائمة المعاملات (مع فلترة)
- `POST /api/transactions` - إضافة معاملة جديدة
- `GET /api/transactions/:id` - تفاصيل معاملة
- `POST /api/transactions/:id/confirm` - تأكيد الاستلام
- `GET /api/notifications` - الإشعارات
- `POST /api/notifications/:id/read` - تحديد كمقروء
- `POST /api/notifications/read-all` - تحديد الكل كمقروء
- `GET /api/reports/financial` - التقرير المالي
