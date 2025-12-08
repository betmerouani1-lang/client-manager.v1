# 🏗️ BET.Merouani Manager

[![Version](https://img.shields.io/badge/version-1.1.0-blue.svg)](https://github.com/betmerouani1-lang/client-manager.v1/releases)
[![License](https://img.shields.io/badge/license-Private-red.svg)]()
[![Node.js](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)]()
[![MongoDB](https://img.shields.io/badge/mongodb-%3E%3D4.4-green.svg)]()
[![React](https://img.shields.io/badge/react-18.3.1-61dafb.svg)]()

> **A comprehensive project management system for architectural firms (BET - Bureau d'Études Techniques) in Algeria**

Full-featured client and project management solution with financial tracking, document management, architect payroll system, and hardware-based licensing.

## 🌟 Highlights

- 🔐 **Hardware-locked licensing** with USB dongle support
- 💼 **Complete project lifecycle** management
- 💰 **Integrated financial tracking** (payments, cashflows, architect salaries)
- 📄 **Document management** with preview and correspondence tracking
- 👥 **Multi-role system** (Director, Architect)
- 🇩🇿 **Localized for Algeria** (French UI, DZD currency, Algerian administrations)
- 📊 **Real-time dashboards** with statistics and reports
- 🎨 **Modern glassmorphism UI** with responsive design

## 📋 Table of Contents

- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Installation](#-installation)
- [Project Structure](#-project-structure)
- [Configuration](#-configuration)
- [Usage](#-usage)
- [API Documentation](#-api-documentation)
- [Database Schema](#-database-schema)
- [Version History](#-version-history)
- [License & Security](#-license--security)
- [Contributing](#-contributing)

## ✨ Features

### 👥 User Management
- **Multi-role authentication system** (Director, Architect)
- Secure password hashing with bcrypt
- JWT-based session management
- Role-based access control (RBAC)

### 📊 Project Management
- **Complete project lifecycle tracking**
- Client and project association
- Real-time project status updates (Ongoing/Completed)
- Project codification system (VILL, BURG, etc.)
- Architect assignment and transfer with full history
- Project deletion with admin password verification
- Advanced search and filtering capabilities

### 💰 Financial Management
- **Payment tracking system**
  - Project cost management
  - Balance calculations (Total Cost, Paid Amount, Remaining)
  - Payment history with timestamps and notes
  - PDF export for payment reports
- **Suivis Chantier (Cashflow Tracking)** *(New in v1.1.0)*
  - Transaction management (Income/Expenses)
  - Real-time balance calculations
  - Project-specific cashflow monitoring
  - Searchable project dropdown with filtering
  - Transaction history with date and description
- **Architect Payroll System**
  - Monthly salary configuration
  - Automated payroll cycle tracking
  - Advance payment management
  - Overdue payment warnings
  - Balance calculations per cycle

### 📄 Document Management
- **Documents & Correspondances system**
- Multiple document types:
  - 📝 Lettre de réserve
  - 📢 Notifications
  - 📋 Demande d'autorisation
  - ✉️ Réponse administration
  - 🎓 Certificats, Rapports
- **Administration source tracking**
  - APC, DUC, Wilaya
  - Direction de l'Urbanisme
  - Protection Civile, Sonelgaz, ADE
- **Document features**
  - Status tracking (En attente, En cours, Résolu, Archivé)
  - Priority levels (Normale, Urgente, Très urgente)
  - File upload (PDF, Word, Excel, Images up to 10MB)
  - In-app preview with download
  - Metadata: received date, notes, uploaded by

### 📐 Plan Management
- **Automated plan code generation**
- Plan type categorization (Architecturaux, Structures, etc.)
- Phase tracking (APS, APD, PC, CTC, DOE)
- Plan linking to projects
- Unique plan number assignment

### 👷 Architect Management
- **Architect profiles with detailed information**
- Monthly salary configuration
- Salary payment day settings
- Payroll cycle tracking (current cycle vs. overdue)
- Advance payment recording with dates and notes
- Absence management with reasons
- Payment history (Salary vs. Advances)
- Automated balance calculation (Remaining to pay)
- Overdue payment warnings and management
- Statistics dashboard (Projects, Income, Remaining balance)

### 👤 Client Management
- Client profiles with contact information
- Wilaya-based location tracking
- Document attachments for clients
- Project history per client

### 🔐 Security Features
- **USB Dongle License System**
  - Machine ID-based authentication
  - 30-day trial period
  - Permanent license activation
  - License expiration tracking
- Encrypted password storage
- Admin password verification for critical operations
- Secure file upload with validation
- Protected API endpoints

### 📈 Dashboard & Reporting
- **Director Dashboard**
  - Real-time statistics (Total projects, Active, Completed)
  - Revenue tracking (Total revenue, Outstanding amounts)
  - Architect overview with financial performance
  - Late payment alerts
  - Export to PDF (Project Summary, Architect Financial Report)
- **Architect Dashboard**
  - Personal project list
  - Project status overview
  - Individual statistics

### 🎨 User Interface
- Modern glassmorphism design
- Responsive layout (Mobile, Tablet, Desktop)
- Dark theme with gradient backgrounds
- Animated UI elements
- Toast notifications for user feedback
- Modal-based forms with click-outside-to-close
- Searchable dropdowns for better UX
- French localization

### 📤 Export Capabilities
- **PDF Export**
  - Payment history
  - Project summaries
  - Architect financial reports
- **Excel Export**
  - Project data with filters
  - Date range selection

### 🗄️ Data Management
- Soft delete functionality (Projects remain recoverable)
- Unified storage path configuration
- Automated database indexing for performance
- Data validation on both frontend and backend

## 🖼️ Screenshots

*Coming soon...*

## 🛠️ Tech Stack

### Frontend
- **React** 18.2.0 - UI framework
- **React Router** 6.x - Navigation
- **Tailwind CSS** 3.x - Styling
- **jsPDF** & **jsPDF-AutoTable** - PDF generation
- **XLSX** - Excel export
- **React Toastify** - Notifications
- **File Saver** - File downloads

### Backend
- **Node.js** 16+ - Runtime
- **Express.js** 4.x - Web framework
- **MongoDB** 4.4+ - Database
- **Mongoose** 6.x - ODM
- **bcrypt** - Password hashing
- **jsonwebtoken** - Authentication
- **Multer** - File uploads
- **node-machine-id** - License system

### Desktop Integration
- **Electron** (Tray App) - Desktop notifications
- **NSIS** - Windows installer
- **VBScript** - Launch scripts

## 📦 Installation

### Prerequisites
```bash
Node.js >= 16.0.0
MongoDB >= 4.4
Git
```

### Clone Repository
```bash
git clone https://github.com/betmerouani1-lang/client-manager.v1.git
cd client-manager.v1
```

### Backend Setup
```bash
cd backend
npm install
```

Create `.env` file:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/client-manager
JWT_SECRET=your-secret-key-here
UPLOAD_PATH=./config/uploads
```

### Frontend Setup
```bash
cd frontend
npm install
```

Create `.env` file:
```env
REACT_APP_API_URL=http://localhost:5000
```

### Database Initialization
```bash
cd backend
node seed.js
```

**Default Admin Credentials:**
- Username: `admin`
- Password: `admin123`

### Start Application

**Development Mode:**
```bash
# Terminal 1 - Backend
cd backend
npm start

# Terminal 2 - Frontend
cd frontend
npm start
```

**Production Mode:**
```bash
# Build frontend
cd frontend
npm run build

# Start backend (serves built frontend)
cd backend
npm start
```

Access application: `http://localhost:5000`

## 📁 Project Structure

```
client-manager.v1/
├── backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   └── uploads/              # File storage
│   ├── controllers/
│   │   ├── projectController.js  # Project logic
│   │   ├── architectController.js
│   │   ├── clientController.js
│   │   ├── codificationController.js
│   │   ├── cashflowController.js
│   │   └── documentController.js
│   ├── middleware/
│   │   ├── authenticate.js       # JWT verification
│   │   └── managerAuth.js        # Role check
│   ├── models/
│   │   ├── Project.js
│   │   ├── Architect.js
│   │   ├── Client.js
│   │   ├── User.js
│   │   ├── Codification.js
│   │   └── ProjectCashflow.js
│   ├── routes/
│   │   ├── projectRoutes.js
│   │   ├── architectRoutes.js
│   │   ├── clientRoutes.js
│   │   ├── authRoutes.js
│   │   ├── codificationRoutes.js
│   │   ├── cashflowRoutes.js
│   │   └── documentRoutes.js
│   ├── utils/
│   │   ├── paths.js              # Path configuration
│   │   └── activityLogger.js     # Logging utility
│   ├── server.js                 # Express app
│   ├── seed.js                   # Database seeder
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AddClientModal.jsx
│   │   │   ├── AddArchitectModal.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── StorageSettings.jsx
│   │   │   └── LicenseSection.jsx
│   │   ├── hooks/
│   │   │   └── useProjects.js
│   │   ├── services/
│   │   │   └── projectService.js
│   │   ├── utils/
│   │   │   ├── dateUtils.js
│   │   │   ├── pdfExport.js
│   │   │   └── exportUtils.js
│   │   ├── App.js
│   │   ├── Login.jsx
│   │   ├── DirectorDashboard.jsx
│   │   ├── ArchitectDashboard.jsx
│   │   ├── Projects.jsx
│   │   ├── Architects.jsx
│   │   ├── ArchitectDetail.jsx
│   │   ├── Clients.jsx
│   │   ├── Codification.jsx
│   │   ├── SuivisChantier.jsx
│   │   ├── SuivisChantierDetail.jsx
│   │   ├── PaymentsPage.jsx
│   │   ├── LicensePage.jsx
│   │   └── index.js
│   └── package.json
├── frontend-server/
│   └── server.js                 # Serve built frontend
├── tray-app/
│   ├── main.js                   # Electron tray app
│   └── package.json
├── installer/
│   └── install.nsi               # NSIS installer script
├── launchers/
│   ├── Launch.vbs
│   ├── LaunchWithSplash.vbs
│   ├── Start Server Mode.bat
│   └── Stop Application.bat
└── README.md
```

## ⚙️ Configuration

### Storage Path
Configure document storage location in Director Dashboard → Settings:
```
Default: ./config/uploads
```

### License System
```javascript
// Machine ID based licensing
const machineId = await machineIdSync();

// Trial period: 30 days
// Activation: USB dongle required
```

### MongoDB Collections
- `users` - System users
- `projects` - Project data
- `architects` - Architect profiles
- `clients` - Client information
- `codifications` - Plan codes
- `projectcashflows` - Cashflow tracking

## 🚀 Usage

### For Directors
1. Login with admin credentials
2. Access Director Dashboard
3. Manage projects, architects, clients
4. View financial reports
5. Configure system settings
6. Track late payments

### For Architects
1. Login with architect credentials
2. View assigned projects
3. Track personal statistics
4. Manage project details
5. Record payments and expenses

## 📡 API Documentation

### Authentication
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

### Projects
```http
GET    /api/projects              # List projects
GET    /api/projects/:id          # Get project
POST   /api/projects/add          # Create project
PUT    /api/projects/:id          # Update project
DELETE /api/projects/:id          # Delete project
POST   /api/projects/:id/transfer-architect  # Transfer
```

### Cashflow
```http
GET    /api/cashflows             # List all cashflows
GET    /api/cashflows/:id         # Get cashflow
POST   /api/cashflows             # Create cashflow
POST   /api/cashflows/:id/transactions  # Add transaction
```

### Documents
```http
GET    /api/projects/:id/documents       # List documents
POST   /api/projects/:id/documents       # Upload document
GET    /api/documents/:id                # Get document
PUT    /api/documents/:id                # Update document
DELETE /api/documents/:id                # Delete document
```

*Full API documentation coming soon...*

## 🗃️ Database Schema

### Project
```javascript
{
  name: String,
  description: String,
  totalCost: Number,
  remainingBalance: Number,
  clientId: ObjectId,
  architectId: ObjectId,
  projectCode: String,
  planType: String,
  phase: String,
  planNumber: String,
  completed: Boolean,
  architectHistory: [ArchitectTransfer],
  createdAt: Date,
  completedAt: Date,
  deleted: Boolean
}
```

### ProjectCashflow
```javascript
{
  projectId: ObjectId,
  clientId: ObjectId,
  architectId: ObjectId,
  transactions: [{
    type: "income" | "expense",
    amount: Number,
    description: String,
    date: Date,
    addedBy: String
  }],
  summary: {
    totalIncome: Number,
    totalExpense: Number,
    currentBalance: Number
  },
  status: String
}
```

*More schemas in documentation...*

## 📝 Version History

### v1.1.0 (December 7, 2025) - Current
**Suivis Chantier Improvements & UX Enhancements**
- ✅ Removed Budget Initial field from cashflow tracking
- ✅ Added searchable project dropdown with real-time filtering
- ✅ Fixed balance calculation (now based purely on transactions)
- ✅ Added click-outside-to-close for Documents modal
- ✅ Added click-outside-to-close for Transfer Architect modal
- ✅ Improved user experience with better form interactions

### v1.0.0 (November 2025)
**Initial Release**
- ✅ Complete project management system
- ✅ Financial tracking and reporting
- ✅ Document management with correspondence
- ✅ Architect and client management
- ✅ USB dongle licensing system
- ✅ Multi-role authentication
- ✅ Plan codification system
- ✅ Dashboard with statistics
- ✅ PDF and Excel exports

## 🔐 License & Security

**License Type:** Private/Proprietary

**Security Features:**
- USB Dongle authentication
- Machine ID verification
- Trial period management (30 days)
- Encrypted password storage
- JWT session management
- File upload validation
- Admin password for critical operations

**License Activation:**
Contact: [Your contact information]

## 🤝 Contributing

This is a private project. For inquiries or support, please contact the development team.

## 👨‍💻 Development Team

**Lead Developer:** [Your Name]  
**Organization:** BET.Merouani  
**Location:** Algeria  

## 📞 Support

For technical support or feature requests:
- Email: [Your email]
- GitHub Issues: [Repository Issues](https://github.com/betmerouani1-lang/client-manager.v1/issues)

## 📄 Changelog

See [CHANGELOG.md](CHANGELOG.md) for detailed version history.

## 🙏 Acknowledgments

Built with modern web technologies to serve the architectural and engineering community in Algeria.

---

**© 2025 BET.Merouani. All rights reserved.**
