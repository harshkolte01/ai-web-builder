# Database Setup Commands for Diff-Based Update System

## 🔄 Database Reset and Setup Commands

### Option 1: Fresh Database Setup (Recommended for Development)

```bash
# 1. Reset the database completely (WARNING: This will delete all data)
npx prisma migrate reset

# 2. Apply all migrations including the new diff-update migration
npx prisma migrate deploy

# 3. Generate the updated Prisma client
npx prisma generate

# 4. (Optional) Seed the database if you have seed data
npx prisma db seed
```

### Option 2: Apply New Changes to Existing Database

```bash
# 1. Push schema changes to database (for development)
npx prisma db push

# 2. Generate the updated Prisma client
npx prisma generate

# 3. (Optional) Create a proper migration file for production
npx prisma migrate dev --name add_project_state_support
```

### Option 3: Production-Safe Migration

```bash
# 1. Create migration file without applying it
npx prisma migrate dev --create-only --name add_project_state_support

# 2. Review the generated migration file
# Check: prisma/migrations/[timestamp]_add_project_state_support/migration.sql

# 3. Apply the migration
npx prisma migrate deploy

# 4. Generate the updated Prisma client
npx prisma generate
```

## 🗃️ Manual Database Reset (If Needed)

If you encounter issues with the automatic reset:

### PostgreSQL (Neon/Supabase)
```sql
-- Connect to your database and run:
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
```

### Then run:
```bash
npx prisma migrate deploy
npx prisma generate
```

## 🔍 Verification Commands

After running the setup, verify everything is working:

```bash
# 1. Check database connection
npx prisma db pull

# 2. View database in browser
npx prisma studio

# 3. Check migration status
npx prisma migrate status

# 4. Validate schema
npx prisma validate
```

## 📋 Complete Setup Sequence

Here's the recommended step-by-step process:

### Step 1: Backup (Production Only)
```bash
# Create a backup of your current database
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Step 2: Choose Your Approach

**For Development Environment:**
```bash
# Complete reset and fresh start
npx prisma migrate reset --force
npx prisma generate
```

**For Production Environment:**
```bash
# Safe migration approach
npx prisma migrate deploy
npx prisma generate
```

### Step 3: Verify Installation
```bash
# Check that new tables/columns exist
npx prisma studio
```

### Step 4: Test the Application
```bash
# Start your development server
npm run dev
```

## 🚨 Troubleshooting

### Issue: "Migration failed"
```bash
# Solution 1: Reset and try again
npx prisma migrate reset
npx prisma migrate deploy

# Solution 2: Manual intervention
npx prisma db push --force-reset
```

### Issue: "Prisma Client out of sync"
```bash
# Regenerate the client
npx prisma generate

# If that doesn't work, clear cache
rm -rf node_modules/.prisma
npm install
npx prisma generate
```

### Issue: "Column already exists"
```bash
# Check current database state
npx prisma db pull

# Compare with your schema
npx prisma migrate status

# Reset if needed
npx prisma migrate reset
```

### Issue: "Permission denied"
```bash
# On Windows, run as administrator
# On Mac/Linux, check database permissions
sudo npx prisma migrate deploy
```

## 📊 Database Schema Verification

After setup, your database should have these new columns:

### Fragment Table
- `project_state` (JSONB) - Stores complete project state
- `diff_patches` (JSONB) - Stores diff patches for changes
- `version` (TEXT) - Project version tracking
- `sandbox_id` (TEXT) - E2B sandbox identifier

### Project Table
- `current_version` (TEXT) - Current project version
- `total_updates` (INTEGER) - Count of updates made
- `last_sandbox_id` (TEXT) - Last used sandbox ID

### Verify with SQL:
```sql
-- Check Fragment table structure
\d "Fragment"

-- Check Project table structure  
\d "Project"

-- Verify indexes exist
\di
```

## 🔧 Environment Variables

Make sure these are set in your `.env` file:

```env
# Database
DATABASE_URL="your-postgresql-connection-string"

# AI API
AI_BASE_URL="your-ai-api-endpoint"
AI_API_KEY="your-ai-api-key"

# E2B Sandbox
SANDBOX_ID="your-e2b-template-id"

# Optional: Debug mode
DEBUG_DIFF_UPDATES=true
```

## 🎯 Quick Test

After setup, test the system:

```bash
# 1. Start the development server
npm run dev

# 2. Create a new project
# 3. Make an update to see if smart updates work
# 4. Check the database to see if project_state is populated

# Query to check project state:
# SELECT id, project_state FROM "Fragment" WHERE project_state IS NOT NULL;
```

## 📝 Migration File Content

If you need to manually create the migration, here's the exact SQL:

```sql
-- Add project state tracking to Fragment table
ALTER TABLE "Fragment" ADD COLUMN IF NOT EXISTS "project_state" JSONB;
ALTER TABLE "Fragment" ADD COLUMN IF NOT EXISTS "diff_patches" JSONB;
ALTER TABLE "Fragment" ADD COLUMN IF NOT EXISTS "version" TEXT DEFAULT '1.0.0';
ALTER TABLE "Fragment" ADD COLUMN IF NOT EXISTS "sandbox_id" TEXT;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS "Fragment_project_state_idx" ON "Fragment" USING GIN ("project_state");
CREATE INDEX IF NOT EXISTS "Fragment_version_idx" ON "Fragment"("version");
CREATE INDEX IF NOT EXISTS "Fragment_sandbox_id_idx" ON "Fragment"("sandbox_id");

-- Add project metadata
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "current_version" TEXT DEFAULT '1.0.0';
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "total_updates" INTEGER DEFAULT 0;
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "last_sandbox_id" TEXT;

-- Create index for project queries
CREATE INDEX IF NOT EXISTS "Project_userId_updatedAt_idx" ON "Project"("userId", "updatedAt" DESC);
```

## ✅ Success Checklist

- [ ] Database migration completed without errors
- [ ] Prisma client generated successfully
- [ ] New columns visible in Prisma Studio
- [ ] Application starts without database errors
- [ ] Can create new projects
- [ ] Smart update toggle appears for existing projects
- [ ] Project state is saved to database

## 🆘 Emergency Rollback

If something goes wrong and you need to rollback:

```bash
# 1. Restore from backup (if you made one)
psql $DATABASE_URL < backup_YYYYMMDD_HHMMSS.sql

# 2. Or remove the new columns manually
psql $DATABASE_URL -c "
ALTER TABLE \"Fragment\" DROP COLUMN IF EXISTS project_state;
ALTER TABLE \"Fragment\" DROP COLUMN IF EXISTS diff_patches;
ALTER TABLE \"Fragment\" DROP COLUMN IF EXISTS version;
ALTER TABLE \"Fragment\" DROP COLUMN IF EXISTS sandbox_id;
ALTER TABLE \"Project\" DROP COLUMN IF EXISTS current_version;
ALTER TABLE \"Project\" DROP COLUMN IF EXISTS total_updates;
ALTER TABLE \"Project\" DROP COLUMN IF EXISTS last_sandbox_id;
"

# 3. Regenerate client for old schema
npx prisma db pull
npx prisma generate
```

Choose the approach that best fits your environment and comfort level with database operations!