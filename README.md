# PM-AJAY Central–State–IA–EA Dashboard System

A comprehensive React web application for managing the PM-AJAY (Pradhan Mantri Ayushman Bharat Health Infrastructure Mission) program with role-based dashboards for Central, State, Implementing Agency (IA), and Executing Agency (EA) users.

## 🚀 Features

### Authentication & Role-Based Access
- Firebase Authentication with email/password
- Four user roles: CENTRAL, STATE, IA, EA
- Protected routes with role-based access control
- Automatic redirection to appropriate dashboard

### Central Dashboard
- National overview with key performance indicators
- State-wise performance comparison
- Fund flow visualization
- Critical alerts monitoring
- Aggregated statistics across all states

### State Dashboard
- State-level statistics and performance metrics
- UC (Utilization Certificate) approval queue with approve/reject functionality
- Agency repository with drill-down capabilities
- Add new Implementing Agency functionality
- Nested EA management under each IA

### IA (Implementing Agency) Dashboard
- UC tracking and management with editable fields
- EA management and performance monitoring
- Work order distribution to EAs
- Project assignment and tracking
- Fund distribution monitoring

### EA (Executing Agency) Dashboard
- Work orders and project status tracking
- Evidence submission system (photos, videos, geo-location)
- Compliance and performance metrics
- Project milestone tracking
- Field operations management

## 🛠️ Technology Stack

- **Frontend**: React 18, React Router v6, Bootstrap 5
- **Backend**: Firebase (Authentication + Firestore)
- **Database**: Cloud Firestore (NoSQL)
- **Styling**: Bootstrap 5 with custom CSS
- **Build Tool**: Create React App

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Firebase project with Authentication and Firestore enabled

## 🔧 Installation & Setup

### 1. Clone and Install Dependencies

```bash
git clone <your-repo-url>
cd pm-ajay-dashboard
npm install
```

### 2. Firebase Configuration

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project named `pm-ajay-test1`
3. Enable Authentication:
   - Go to Authentication > Sign-in method
   - Enable Email/Password provider
4. Enable Firestore:
   - Go to Firestore Database
   - Create database in production mode
   - Set location to Asia (Delhi)
5. Get your Firebase config:
   - Go to Project Settings > General
   - Scroll down to "Your apps" section
   - Add a web app and copy the config

### 3. Update Firebase Configuration

Edit `src/config/firebase.js` and replace the placeholder values with your actual Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "pm-ajay-test1.firebaseapp.com",
  projectId: "pm-ajay-test1",
  storageBucket: "pm-ajay-test1.appspot.com",
  messagingSenderId: "your-messaging-sender-id",
  appId: "your-app-id"
};
```

Also update the same config in `scripts/seedDatabase.js`.

### 4. Seed the Database

Run the database seeding script to populate demo data:

```bash
npm run seed
```

This will create:
- Demo user accounts for all roles
- States data (Maharashtra, Uttar Pradesh)
- Implementing Agencies and Executing Agencies
- Projects and work orders
- Utilization certificates
- Evidence submissions
- Alerts and notifications

## 🧑‍💻 Demo Accounts

After seeding, you can login with these demo accounts (password: `password123`):

### Central Admin
- Email: `central@pmajay.gov.in`

### State Officers
- Maharashtra: `state.mh@govt.in`
- Uttar Pradesh: `state.up@govt.in`

### Implementing Agencies
- Mumbai: `ia.mh.mumbai@agency.com`
- Pune: `ia.mh.pune@agency.com`
- Lucknow: `ia.up.lucknow@agency.com`
- Kanpur: `ia.up.kanpur@agency.com`

### Executing Agencies
- Mumbai EA: `ea.mh.mumbai.001@field.com`
- Pune EA: `ea.mh.pune.001@field.com`
- Lucknow EA: `ea.up.lucknow.001@field.com`
- Kanpur EA: `ea.up.kanpur.001@field.com`

## 🚀 Running the Application

### Development Mode
```bash
npm start
```
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

### Production Build
```bash
npm run build
```

## 📁 Project Structure

```
src/
├── components/
│   ├── auth/
│   │   ├── Login.js
│   │   └── ProtectedRoute.js
│   ├── common/
│   │   └── Navbar.js
│   └── dashboards/
│       ├── CentralDashboard.js
│       ├── StateDashboard.js
│       ├── IADashboard.js
│       └── EADashboard.js
├── config/
│   └── firebase.js
├── App.js
└── index.js

scripts/
└── seedDatabase.js
```

## 🗄️ Database Schema

### Collections

1. **users** - User profiles with roles and metadata
2. **states** - State-level information and statistics  
3. **implementingAgencies** - IA details and performance metrics
4. **executingAgencies** - EA information and compliance data
5. **projects** - Project details and tracking information
6. **workOrders** - Work assignments between IAs and EAs
7. **utilizationCertificates** - Fund utilization tracking
8. **evidenceSubmissions** - Project evidence and documentation
9. **alerts** - System notifications and messages

## 🔐 Security Features

- Role-based access control (RBAC)
- Firebase Authentication integration
- Protected routes with automatic redirection
- User session management
- Secure database rules (configure in Firebase Console)

## 🎨 UI/UX Features

- Responsive Bootstrap design
- Role-specific color coding
- Interactive data tables
- Modal dialogs for forms
- Loading states and error handling
- Real-time data updates
- Mobile-friendly interface

## 🧪 Key Functionalities

### State Dashboard
- **UC Approval**: Approve/reject utilization certificates with automatic alerts
- **Agency Management**: Add new IAs with complete details
- **Drill-down Navigation**: Explore IA-EA hierarchies

### IA Dashboard  
- **UC Tracking**: Edit and manage utilization certificates
- **Work Order Assignment**: Distribute projects to EAs via dropdown selection
- **EA Performance**: Monitor EA compliance and project status

### EA Dashboard
- **Evidence Submission**: Upload project evidence with geo-location
- **Work Order Management**: Track assigned projects and milestones
- **Compliance Tracking**: Monitor performance metrics

## 🔄 Data Flow

1. **Central** monitors national-level metrics and alerts
2. **States** approve UCs and manage IA registrations
3. **IAs** track UCs, assign work orders to EAs
4. **EAs** submit evidence and manage field operations
5. **Alerts** flow upward through the hierarchy for notifications

## 🛠️ Customization

### Adding New Roles
1. Update user creation in `seedDatabase.js`
2. Add new dashboard component
3. Update routing in `App.js`
4. Add role check in `ProtectedRoute.js`

### Extending Dashboards
- Each dashboard is modular and can be extended with new components
- Use Firebase Firestore queries to fetch relevant data
- Follow Bootstrap component patterns for consistency

## 📝 Available Scripts

- `npm start` - Start development server
- `npm run build` - Build for production  
- `npm test` - Run tests
- `npm run seed` - Seed database with demo data

## 🐛 Troubleshooting

### Common Issues
1. **Firebase config errors**: Ensure all config values are correct
2. **Seeding failures**: Check Firebase rules and authentication
3. **Route issues**: Verify user roles and protected route setup
4. **Bootstrap styling**: Ensure Bootstrap CSS and JS are loaded

### Firebase Security Rules
Make sure to configure appropriate Firestore security rules in the Firebase Console for production use.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**Note**: This is a demonstration system. For production deployment, implement proper security rules, input validation, error handling, and performance optimizations.

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
