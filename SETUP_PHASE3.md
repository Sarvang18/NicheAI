# Phase 3 — Setup Guide

## Prerequisites
- AWS Account (free tier is sufficient)
- Node.js 18+ installed
- Supabase project with PostgreSQL

---

## 1. AWS DynamoDB Setup

### Create `ChatMessages` Table
1. Go to **DynamoDB** → **Create table**
2. Table name: `ChatMessages`
3. Partition key: `messageId` (String)
4. Click **Create table**
5. After creation, go to **Indexes** tab → **Create index**:
   - Partition key: `sessionUuid` (String)
   - Sort key: `createdAt` (String)
   - Index name: `SessionIndex`
6. Enable TTL:
   - Go to **Additional settings** → **Time to Live (TTL)**
   - Attribute name: `ttl`
   - Click **Turn on TTL**

### Create `AssistantAnalytics` Table
1. Go to **DynamoDB** → **Create table**
2. Table name: `AssistantAnalytics`
3. Partition key: `assistantId` (String)
4. Sort key: `date` (String)
5. Click **Create table**

---

## 2. AWS S3 Setup

### Create Bucket
1. Go to **S3** → **Create bucket**
2. Bucket name: `niche-ai-assets-<your-name>` (must be globally unique)
3. Region: `ap-south-1` (or your preferred region)
4. **Uncheck** "Block all public access" (needed for avatar URLs)
5. Acknowledge the warning → Create bucket

### Set Bucket Policy (public read)
1. Go to bucket → **Permissions** → **Bucket policy**
2. Paste:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicRead",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::YOUR-BUCKET-NAME/*"
    }
  ]
}
```
3. Replace `YOUR-BUCKET-NAME` with your actual bucket name

---

## 3. AWS IAM Setup

### Create IAM User
1. Go to **IAM** → **Users** → **Create user**
2. User name: `niche-ai-backend`
3. Attach policies: `AmazonDynamoDBFullAccess`, `AmazonS3FullAccess`
4. Create the user
5. Go to **Security credentials** → **Create access key**
6. Select "Application running outside AWS" → Create
7. **Save both keys** — you'll need them for `.env`

---

## 4. Environment Variables

Add to `backend/.env`:

```env
# AWS
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
DYNAMODB_MESSAGES_TABLE=ChatMessages
DYNAMODB_ANALYTICS_TABLE=AssistantAnalytics
S3_BUCKET_NAME=niche-ai-assets-your-name

# Internal job secret (any random string)
INTERNAL_JOB_SECRET=your-random-secret-here
```

---

## 5. Run SQL Migration

```bash
cd backend
npx ts-node scratch/run_migration.ts
```

This adds Phase 3 columns to the `assistants` table and creates new tables:
- `slug_reservations` — temporary slug reservations for creators
- `creator_stats` — daily rolled-up analytics
- `featured_assistants` — curated featured list

---

## 6. Verify Setup

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

You should see in the backend logs:
```
DynamoDB client initialized for region: ap-south-1
S3 client initialized for bucket: niche-ai-assets-your-name
Backend server is running on port 4000
Sitemap cron job scheduled (every hour).
Stats rollup cron job scheduled (daily at midnight).
```

---

## Graceful Degradation

If AWS credentials are missing or invalid:
- **DynamoDB** → Falls back to PostgreSQL for message storage
- **S3** → Avatar uploads will return an error (emoji avatars still work)
- **All other features** continue to work normally
