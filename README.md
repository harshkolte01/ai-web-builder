# 🚀 AI Website Builder

An intelligent, full-stack web development platform that transforms natural language descriptions into fully functional websites using advanced AI technology.

![AI Website Builder](https://img.shields.io/badge/AI-Powered-blue?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)

## ✨ Features

### 🤖 AI-Powered Development
- **Natural Language to Code**: Describe what you want to build, and AI generates complete, production-ready websites
- **Smart Code Generation**: Creates React components, pages, layouts, and styling automatically
- **Context-Aware AI**: Understands project structure and maintains consistency across components

### ⚡ Smart Update System
- **Diff-Based Updates**: Make incremental changes without regenerating entire projects
- **Theme Preservation**: Maintains existing styling, colors, and design patterns during updates
- **Targeted Modifications**: Only modifies files directly related to your request
- **Hot Reload Compatible**: Changes are applied incrementally for faster preview updates

### 🛠️ Real-Time Development Environment
- **Live Sandbox Execution**: Code runs in isolated E2B sandboxes with real-time preview
- **Instant Feedback**: See your changes immediately as AI builds your project
- **Terminal Access**: Full development environment with package management
- **File System Management**: Complete control over project structure and files

### 📊 Project Management
- **State Persistence**: Maintains complete project history and version tracking
- **Collaborative Interface**: Chat-based interaction with AI for iterative development
- **Project Organization**: Manage multiple projects with individual state tracking
- **Version Control**: Track changes and maintain project evolution history

### 🎨 Advanced UI/UX
- **Responsive Design**: Mobile-first approach with adaptive layouts
- **Modern UI Components**: Built with Radix UI and Tailwind CSS
- **Dark/Light Mode**: Theme switching with system preference detection
- **Real-time Streaming**: Live updates during AI processing

## 🏗️ Architecture

### Frontend Stack
- **Next.js 15** - React framework with App Router
- **React 19** - Latest React with concurrent features
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Radix UI** - Accessible component primitives
- **tRPC** - End-to-end type safety

### Backend & Infrastructure
- **PostgreSQL** - Primary database with Prisma ORM
- **Clerk** - Authentication and user management
- **E2B Sandboxes** - Isolated code execution environments
- **Trigger.dev** - Background job processing
- **Vercel** - Deployment and hosting

### AI & Processing
- **Claude Sonnet 4** - Advanced AI model for code generation
- **Diff Engine** - Intelligent code modification system
- **Project State Manager** - Context-aware project tracking
- **Smart Prompting** - Optimized AI interactions

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- Clerk account for authentication
- E2B account for sandboxes
- AI API access (Claude)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/harshkolte01/ai-web-builder.git
   cd ai-website-builder
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Configure the following variables:
   ```env
   # Database
   DATABASE_URL="postgresql://username:password@localhost:5432/ai_website_builder"
   
   # Authentication (Clerk)
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
   CLERK_SECRET_KEY="sk_test_..."
   NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
   NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
   
   # AI API
   AI_BASE_URL="https://api.anthropic.com"
   AI_API_KEY="sk-ant-..."
   
   # E2B Sandboxes
   E2B_API_KEY="e2b_..."
   SANDBOX_ID="your-sandbox-template-id"
   
   # Trigger.dev
   TRIGGER_SECRET_KEY="tr_dev_..."
   ```

4. **Set up the database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Start Trigger.dev (in another terminal)**
   ```bash
   npx trigger.dev dev
   ```

Visit [http://localhost:3000](http://localhost:3000) to see your application.

## 📖 Usage

### Creating Your First Project

1. **Sign in** to your account
2. **Describe your project** in natural language:
   ```
   Create a modern landing page for a SaaS product with:
   - Hero section with call-to-action
   - Features showcase
   - Pricing table
   - Contact form
   - Dark mode support
   ```
3. **Watch AI build** your project in real-time
4. **Preview and iterate** with additional requests

### Making Smart Updates

1. **Toggle Smart Update mode** for existing projects
2. **Request specific changes**:
   ```
   Add a testimonials section below the features
   Change the primary color to green
   Add a newsletter signup form to the footer
   ```
3. **AI applies targeted changes** while preserving existing functionality

### Advanced Features

- **Theme Preservation**: Existing styles and branding are maintained
- **Component Reuse**: AI understands and extends existing components  
- **Responsive Design**: All generated code is mobile-first
- **Accessibility**: Built-in ARIA labels and semantic HTML
- **Performance**: Optimized code with best practices

## 🛠️ Development

### Project Structure
```
ai-website-builder/
├── src/
│   ├── app/                 # Next.js App Router
│   ├── components/          # Reusable UI components
│   ├── lib/                 # Utilities and configurations
│   ├── modules/             # Feature modules
│   │   ├── home/           # Home page functionality
│   │   └── projects/       # Project management
│   ├── trigger/            # Background job functions
│   └── trpc/               # API layer
├── prisma/                 # Database schema and migrations
├── public/                 # Static assets
└── sandbox-templates/      # E2B sandbox configurations
```

### Key Components

- **Project State Manager** (`src/lib/project-state-manager.ts`) - Handles project persistence and versioning
- **Diff Engine** (`src/lib/diff-engine.ts`) - Manages incremental code updates
- **Code Agent** (`src/trigger/function.ts`) - AI-powered code generation
- **Enhanced Message Form** - Smart update interface
- **Project Preview** - Real-time sandbox preview

### Database Schema

The application uses PostgreSQL with the following main entities:
- **Projects** - User projects with state tracking
- **Messages** - Chat history and AI interactions  
- **Fragments** - Generated code and project snapshots

## 🔧 Configuration

### Environment Setup

The application requires several external services:

1. **Database**: PostgreSQL for data persistence
2. **Authentication**: Clerk for user management
3. **AI Processing**: Claude API for code generation
4. **Sandboxes**: E2B for code execution
5. **Background Jobs**: Trigger.dev for async processing

### Customization

- **AI Prompts**: Modify prompts in `src/prompt.ts`
- **UI Theme**: Customize Tailwind config and CSS variables
- **Sandbox Templates**: Update E2B configurations in `sandbox-templates/`

## 📚 Documentation

- [Integration Guide](INTEGRATION_GUIDE.md) - Detailed setup instructions
- [Diff Update System](DIFF_UPDATE_SYSTEM.md) - Smart update architecture
- [Simple Integration](SIMPLE_INTEGRATION.md) - Quick start guide

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Anthropic** for Claude AI capabilities
- **E2B** for sandbox infrastructure  
- **Vercel** for deployment platform
- **Clerk** for authentication services
- **Trigger.dev** for background processing

## 📞 Support

- **Documentation**: Check our comprehensive guides
- **Issues**: Report bugs on GitHub Issues
- **Discussions**: Join our GitHub Discussions
- **Email**: support@ai-website-builder.com

---

**Built with ❤️ using Next.js, AI, and modern web technologies**
