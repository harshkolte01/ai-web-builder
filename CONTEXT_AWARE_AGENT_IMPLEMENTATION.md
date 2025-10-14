# Context-Aware AI Agent Implementation

## Overview

This implementation enables the AI agent to read and understand existing project files when making updates, ensuring continuity and consistency in project development. The agent can now differentiate between creating new projects and updating existing ones.

## Key Changes Made

### 1. Enhanced Trigger Function (`src/trigger/function.ts`)

#### Updated Payload Interface
```typescript
// Before
run: async (payload: { request: string; messageId?: string }, { ctx }) => {

// After  
run: async (payload: { 
  request: string; 
  messageId?: string; 
  projectId?: string; 
  existingFiles?: Array<{path: string, content: string}>;
}, { ctx }) => {
```

#### Agent State Initialization with Context
- **New Projects**: Uses default initialization (empty files)
- **Existing Projects**: Initializes with existing project files

```typescript
const initialState: AgentState | undefined = payload.existingFiles?.length ? {
  summary: `Task: ${payload.request}\nProject Context: Updating existing project with ${payload.existingFiles.length} files`,
  files: payload.existingFiles.reduce((acc, file) => {
    acc[file.path] = file.content;
    return acc;
  }, {} as {[path: string]: string})
} : undefined;
```

#### Enhanced System Prompt
- Detects project update mode
- Shows available project files
- Instructs AI to read existing implementation before making changes

```typescript
const systemPromptWithState = `${PROMPT}

${isProjectUpdate ? `
🔄 PROJECT UPDATE MODE:
This is an update to an existing project. You have access to the current implementation files.
IMPORTANT: Read and understand the existing code before making changes.
` : ''}

Available Project Files:
${Object.keys(agentState.files).map(path => `- ${path}`).join('\n')}
`;
```

### 2. Updated Message Creation Procedures

#### Messages Router (`src/modules/messages/server/procedure.ts`)
- Fetches latest fragment with existing files
- Passes project context to trigger function

```typescript
// Get project with latest fragment
const project = await prisma.project.findUnique({
  where: { id: input.projectId, userId: ctx.userId },
  include: {
    messages: {
      include: { fragment: true },
      orderBy: { createdAt: 'desc' },
      take: 1
    }
  }
});

// Extract existing files
const existingFiles = latestFragment?.files?.files || [];

// Trigger with context
await tasks.trigger("code-agent", {
  request: input.value,
  messageId: createdMessage.id,
  projectId: input.projectId,
  existingFiles: existingFiles
});
```

#### Projects Router (`src/modules/projects/server/procedure.ts`)
- Updated both `create` and `addMessage` procedures
- New projects pass empty `existingFiles` array
- Existing projects fetch and pass current files

### 3. Type-Safe File Extraction
Implemented proper TypeScript handling for JSON field access:

```typescript
const existingFiles = latestFragment?.files && 
  typeof latestFragment.files === 'object' && 
  latestFragment.files !== null &&
  'files' in latestFragment.files
  ? (latestFragment.files as { files: Array<{path: string, content: string}> }).files
  : [];
```

## How It Works

### Flow for New Projects
1. User creates project from home page
2. `projects.create` procedure triggers with `existingFiles: []`
3. AI agent starts fresh with no context
4. Creates new implementation from scratch

### Flow for Existing Projects
1. User sends message within existing project
2. `messages.create` procedure fetches latest fragment
3. Extracts existing files from fragment
4. Triggers AI agent with project context
5. AI agent initializes with existing files
6. System prompt instructs to read current implementation
7. AI makes targeted updates while maintaining consistency

## Benefits

### ✅ Context Awareness
- AI knows when updating vs creating
- Has access to current implementation
- Can maintain code consistency

### ✅ Incremental Updates
- Makes targeted changes instead of full rewrites
- Preserves existing functionality
- Maintains project structure

### ✅ Code Continuity
- Understands existing patterns
- Follows established conventions
- Builds upon current implementation

### ✅ Smart Decision Making
- Can read files before modifying
- Understands dependencies
- Makes informed architectural decisions

## Testing

Created comprehensive test suite (`test-context-aware-agent.js`) that validates:

- ✅ Trigger payload structure for both new and existing projects
- ✅ Agent state initialization with and without existing files
- ✅ System prompt generation with project context
- ✅ File extraction logic from database fragments

## Usage Examples

### Creating New Project
```typescript
// Home page form submission
await trpc.projects.create.mutate({
  name: "My New App",
  message: "Create a React todo application"
});
// Result: AI starts fresh, creates new implementation
```

### Updating Existing Project
```typescript
// Within project chat
await trpc.messages.create.mutate({
  projectId: "existing-project-id",
  value: "Add a delete button to each todo item"
});
// Result: AI reads existing files, makes targeted updates
```

## Technical Implementation Details

### Database Schema
- Leverages existing `Fragment` model with JSON `files` field
- No schema changes required
- Backward compatible with existing data

### Performance Considerations
- Only fetches latest fragment (not all messages)
- Efficient file extraction with proper typing
- Minimal database queries

### Error Handling
- Graceful fallback to empty files array
- Proper TypeScript error handling
- Maintains functionality if fragment missing

## Future Enhancements

### Potential Improvements
1. **File Versioning**: Track file changes over time
2. **Selective File Loading**: Only load relevant files for specific requests
3. **Dependency Analysis**: Understand file relationships
4. **Change Detection**: Highlight what changed between versions

### Monitoring
- Log project context usage
- Track update vs create ratios
- Monitor AI agent performance with context

## Conclusion

This implementation successfully addresses the core requirement: **the AI agent now reads existing project files when making updates, ensuring continuity and intelligent incremental development rather than always starting from scratch.**

The solution is:
- ✅ **Backward Compatible**: Existing projects continue to work
- ✅ **Type Safe**: Proper TypeScript implementation
- ✅ **Performant**: Efficient database queries
- ✅ **Tested**: Comprehensive test coverage
- ✅ **Documented**: Clear implementation guide

Users can now confidently make iterative improvements to their projects, knowing the AI will understand and build upon their existing implementation.