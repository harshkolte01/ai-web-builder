# Diff-Based Update System - Integration Guide

## 🚀 Quick Start

### 1. Database Setup

First, apply the database migrations:

```bash
# Apply the new schema changes
npx prisma db push

# Generate the updated Prisma client
npx prisma generate
```

### 2. Using the Enhanced Message Form

Replace the existing message form in your project view with the new enhanced version:

```typescript
// In src/app/projects/[projectID]/page.tsx or similar
import { EnhancedMessageForm } from "@/modules/projects/ui/components/enhanced-message-form";

// Replace the existing MessageForm with:
<EnhancedMessageForm 
  projectId={projectId}
  hasExistingProject={messages.length > 0}
  onMessageSent={() => {
    // Handle message sent
    refetch();
  }}
/>
```

### 3. Testing the System

#### Test Scenario 1: New Project Creation
1. Create a new project with a basic request like "Create a modern landing page"
2. Wait for the project to be generated
3. Notice that the "Smart Update" toggle now appears

#### Test Scenario 2: Smart Updates
1. With an existing project, toggle "Smart Update" ON
2. Make a specific request like "Add a dark mode toggle to the navbar"
3. Observe that only relevant files are modified
4. Check that existing styling and functionality is preserved

#### Test Scenario 3: Full Regeneration
1. With an existing project, toggle "Smart Update" OFF
2. Make a major request like "Completely redesign with a different color scheme"
3. Observe that the entire project is regenerated

## 🔧 Configuration

### Environment Variables

Ensure these environment variables are set:

```env
# Existing variables
DATABASE_URL="your-database-url"
AI_BASE_URL="your-ai-api-url"
AI_API_KEY="your-ai-api-key"
SANDBOX_ID="your-e2b-sandbox-template-id"

# Optional: Enable debug logging
DEBUG_DIFF_UPDATES=true
```

### Trigger.dev Configuration

The system uses the existing trigger configuration. No additional setup required.

## 🧪 Testing Checklist

### Basic Functionality
- [ ] New projects can be created normally
- [ ] Smart Update toggle appears for existing projects
- [ ] Smart updates apply targeted changes
- [ ] Full regeneration still works as before
- [ ] Project state is properly saved and loaded

### Advanced Features
- [ ] Theme preservation works correctly
- [ ] File structure is maintained during smart updates
- [ ] Hot reload functions properly
- [ ] Error handling works for failed updates
- [ ] Database stores project state and diff patches

### Edge Cases
- [ ] Very large projects (50+ files)
- [ ] Projects with complex dependencies
- [ ] Conflicting simultaneous updates
- [ ] Network interruptions during updates
- [ ] Invalid or corrupted project state

## 🐛 Troubleshooting

### Common Issues

#### 1. "Smart Update toggle not appearing"
**Cause**: Project doesn't have existing files or fragment data is missing
**Solution**: 
- Check if the project has generated files
- Verify fragment data in database
- Try creating a new message first

#### 2. "Changes not being applied"
**Cause**: E2B sandbox connection issues or file write failures
**Solution**:
- Check E2B sandbox status
- Verify sandbox template is accessible
- Check trigger.dev logs for errors

#### 3. "Theme not preserved during updates"
**Cause**: Theme detection not working properly
**Solution**:
- Check if global CSS files are being detected
- Verify theme class extraction logic
- Review project state manager logs

#### 4. "TypeScript errors in components"
**Cause**: tRPC procedures not properly registered
**Solution**:
- Ensure new procedures are added to the router
- Regenerate Prisma client
- Restart development server

### Debug Commands

```bash
# Check database schema
npx prisma studio

# View trigger logs
npx trigger.dev dev

# Check project state (add debugging endpoint)
curl http://localhost:3000/api/debug/project-state?projectId=YOUR_PROJECT_ID
```

## 📊 Monitoring

### Key Metrics to Track

1. **Update Success Rate**: Percentage of successful smart updates
2. **Processing Time**: Average time for smart updates vs full regeneration
3. **File Change Count**: Number of files modified per update
4. **Theme Preservation Rate**: How often themes are successfully preserved
5. **User Satisfaction**: Feedback on update quality and speed

### Logging

The system includes comprehensive logging:

```typescript
// Example log entries you'll see
logger.log("Smart update detected", { projectId, isSmartUpdate: true });
logger.log("Project state loaded", { filesCount, version });
logger.log("Diff patches generated", { patchCount, changedFiles });
logger.log("Smart update completed", { success: true, iterations: 12 });
```

## 🔄 Migration from Existing Projects

Existing projects will automatically work with the new system:

1. **First Update**: When a user makes their first update to an existing project, the system will:
   - Scan the current project structure
   - Create initial project state
   - Enable smart update functionality

2. **Backwards Compatibility**: All existing functionality remains unchanged
   - Old projects continue to work
   - Full regeneration is still available
   - No data migration required

## 🚀 Deployment

### Production Checklist

- [ ] Database migrations applied
- [ ] Environment variables configured
- [ ] Trigger.dev functions deployed
- [ ] E2B sandbox templates updated
- [ ] Monitoring and logging configured
- [ ] Error tracking enabled

### Performance Considerations

1. **Database**: The new JSONB columns may require indexing for large datasets
2. **Memory**: Project state management uses additional memory
3. **Processing**: Smart updates are faster but use more AI iterations for analysis

## 📈 Usage Analytics

Track these metrics to understand system usage:

```sql
-- Smart update usage rate
SELECT 
  COUNT(CASE WHEN content LIKE '[SMART_UPDATE]%' THEN 1 END) as smart_updates,
  COUNT(*) as total_updates,
  (COUNT(CASE WHEN content LIKE '[SMART_UPDATE]%' THEN 1 END) * 100.0 / COUNT(*)) as smart_update_percentage
FROM "Message" 
WHERE role = 'USER' 
AND "createdAt" > NOW() - INTERVAL '30 days';

-- Average processing time by update type
SELECT 
  CASE WHEN content LIKE '[SMART_UPDATE]%' THEN 'Smart Update' ELSE 'Full Regeneration' END as update_type,
  AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) as avg_processing_seconds
FROM "Message" m
JOIN "Fragment" f ON f."messageID" = m.id
WHERE m.role = 'ASSISTANT'
GROUP BY update_type;
```

## 🎯 Next Steps

After successful integration:

1. **Monitor Usage**: Track how users interact with smart updates
2. **Gather Feedback**: Collect user feedback on update quality
3. **Optimize Performance**: Fine-tune based on real usage patterns
4. **Add Features**: Consider implementing visual diff viewer or rollback functionality
5. **Scale**: Optimize for larger projects and more concurrent users

## 📞 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review the comprehensive documentation in `DIFF_UPDATE_SYSTEM.md`
3. Check trigger.dev logs for detailed error information
4. Verify database state using Prisma Studio

The diff-based update system is designed to be robust and backwards-compatible, but monitoring during initial deployment is recommended to ensure smooth operation.