const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, collection, addDoc } = require('firebase/firestore');

// Firebase config - replace with your actual config
const firebaseConfig = {
  apiKey: "AIzaSyC31hB76zuzxTzeXaG3pZK8CJuaSAwTNtA",
  authDomain: "pm-ajay-test3.firebaseapp.com",
  projectId: "pm-ajay-test3",
  storageBucket: "pm-ajay-test3.firebasestorage.app",
  messagingSenderId: "871978568049",
  appId: "1:871978568049:web:488b9e816cbeceff2c0ed0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Demo users data
const demoUsers = [
  { email: 'central@pmajay.gov.in', password: 'password123', role: 'CENTRAL', displayName: 'Central Admin', stateCode: null, iaCode: null, eaCode: null },
  { email: 'state.mh@govt.in', password: 'password123', role: 'STATE', displayName: 'Maharashtra State Officer', stateCode: 'MH', iaCode: null, eaCode: null },
  { email: 'state.up@govt.in', password: 'password123', role: 'STATE', displayName: 'Uttar Pradesh State Officer', stateCode: 'UP', iaCode: null, eaCode: null },
  { email: 'ia.mh.mumbai@agency.com', password: 'password123', role: 'IA', displayName: 'Mumbai IA Manager', stateCode: 'MH', iaCode: 'IA-MH-001', eaCode: null },
  { email: 'ia.mh.pune@agency.com', password: 'password123', role: 'IA', displayName: 'Pune IA Manager', stateCode: 'MH', iaCode: 'IA-MH-002', eaCode: null },
  { email: 'ia.up.lucknow@agency.com', password: 'password123', role: 'IA', displayName: 'Lucknow IA Manager', stateCode: 'UP', iaCode: 'IA-UP-001', eaCode: null },
  { email: 'ia.up.kanpur@agency.com', password: 'password123', role: 'IA', displayName: 'Kanpur IA Manager', stateCode: 'UP', iaCode: 'IA-UP-002', eaCode: null },
  { email: 'ea.mh.mumbai.001@field.com', password: 'password123', role: 'EA', displayName: 'Mumbai EA 001', stateCode: 'MH', iaCode: 'IA-MH-001', eaCode: 'EA-MH-001' },
  { email: 'ea.mh.mumbai.002@field.com', password: 'password123', role: 'EA', displayName: 'Mumbai EA 002', stateCode: 'MH', iaCode: 'IA-MH-001', eaCode: 'EA-MH-002' },
  { email: 'ea.mh.pune.001@field.com', password: 'password123', role: 'EA', displayName: 'Pune EA 001', stateCode: 'MH', iaCode: 'IA-MH-002', eaCode: 'EA-MH-003' },
  { email: 'ea.mh.pune.002@field.com', password: 'password123', role: 'EA', displayName: 'Pune EA 002', stateCode: 'MH', iaCode: 'IA-MH-002', eaCode: 'EA-MH-004' },
  { email: 'ea.up.lucknow.001@field.com', password: 'password123', role: 'EA', displayName: 'Lucknow EA 001', stateCode: 'UP', iaCode: 'IA-UP-001', eaCode: 'EA-UP-001' },
  { email: 'ea.up.lucknow.002@field.com', password: 'password123', role: 'EA', displayName: 'Lucknow EA 002', stateCode: 'UP', iaCode: 'IA-UP-001', eaCode: 'EA-UP-002' },
  { email: 'ea.up.kanpur.001@field.com', password: 'password123', role: 'EA', displayName: 'Kanpur EA 001', stateCode: 'UP', iaCode: 'IA-UP-002', eaCode: 'EA-UP-003' },
  { email: 'ea.up.kanpur.002@field.com', password: 'password123', role: 'EA', displayName: 'Kanpur EA 002', stateCode: 'UP', iaCode: 'IA-UP-002', eaCode: 'EA-UP-004' }
];

// States data
const statesData = [
  {
    stateCode: 'MH',
    stateName: 'Maharashtra',
    totalBudget: 15000000000,
    totalDistricts: 36,
    totalIAs: 2,
    totalEAs: 4,
    fundUtilization: 78.5,
    totalProjects: 45,
    completedProjects: 28,
    ongoingProjects: 17,
    createdAt: new Date(),
    lastUpdated: new Date()
  },
  {
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    totalBudget: 25000000000,
    totalDistricts: 75,
    totalIAs: 2,
    totalEAs: 4,
    fundUtilization: 72.3,
    totalProjects: 67,
    completedProjects: 41,
    ongoingProjects: 26,
    createdAt: new Date(),
    lastUpdated: new Date()
  }
];

// Implementing Agencies data
const iaData = [
  {
    iaCode: 'IA-MH-001',
    iaName: 'Mumbai Health Implementation Agency',
    stateCode: 'MH',
    district: 'Mumbai',
    totalFunds: 7500000000,
    fundsDistributed: 5800000000,
    projectCompletion: 82.5,
    totalEAs: 2,
    contactPerson: 'Dr. Rajesh Sharma',
    contactPhone: '+91-9876543210',
    contactEmail: 'ia.mh.mumbai@agency.com',
    createdAt: new Date(),
    lastUpdated: new Date()
  },
  {
    iaCode: 'IA-MH-002',
    iaName: 'Pune Health Implementation Agency',
    stateCode: 'MH',
    district: 'Pune',
    totalFunds: 7500000000,
    fundsDistributed: 5200000000,
    projectCompletion: 75.8,
    totalEAs: 2,
    contactPerson: 'Dr. Priya Patil',
    contactPhone: '+91-9876543211',
    contactEmail: 'ia.mh.pune@agency.com',
    createdAt: new Date(),
    lastUpdated: new Date()
  },
  {
    iaCode: 'IA-UP-001',
    iaName: 'Lucknow Health Implementation Agency',
    stateCode: 'UP',
    district: 'Lucknow',
    totalFunds: 12500000000,
    fundsDistributed: 9800000000,
    projectCompletion: 68.4,
    totalEAs: 2,
    contactPerson: 'Dr. Amit Kumar',
    contactPhone: '+91-9876543212',
    contactEmail: 'ia.up.lucknow@agency.com',
    createdAt: new Date(),
    lastUpdated: new Date()
  },
  {
    iaCode: 'IA-UP-002',
    iaName: 'Kanpur Health Implementation Agency',
    stateCode: 'UP',
    district: 'Kanpur',
    totalFunds: 12500000000,
    fundsDistributed: 8900000000,
    projectCompletion: 74.2,
    totalEAs: 2,
    contactPerson: 'Dr. Sunita Singh',
    contactPhone: '+91-9876543213',
    contactEmail: 'ia.up.kanpur@agency.com',
    createdAt: new Date(),
    lastUpdated: new Date()
  }
];

// Executing Agencies data
const eaData = [
  {
    eaCode: 'EA-MH-001',
    eaName: 'Mumbai Field Operations Unit 1',
    iaCode: 'IA-MH-001',
    stateCode: 'MH',
    complianceScore: 92,
    workforce: 156,
    location: { latitude: 19.0760, longitude: 72.8777, address: 'Mumbai, Maharashtra' },
    contactPerson: 'Ravi Mehta',
    contactPhone: '+91-9876543214',
    contactEmail: 'ea.mh.mumbai.001@field.com',
    specialization: ['Hospital Infrastructure', 'Medical Equipment'],
    currentProjects: ['PROJ-MH-001', 'PROJ-MH-003'],
    allocatedBudget: 250000000,
    createdAt: new Date(),
    lastUpdated: new Date(),
    isActive: true
  },
  {
    eaCode: 'EA-MH-002',
    eaName: 'Mumbai Field Operations Unit 2',
    iaCode: 'IA-MH-001',
    stateCode: 'MH',
    complianceScore: 88,
    workforce: 142,
    location: { latitude: 19.1136, longitude: 72.8697, address: 'Mumbai, Maharashtra' },
    contactPerson: 'Sneha Desai',
    contactPhone: '+91-9876543215',
    contactEmail: 'ea.mh.mumbai.002@field.com',
    specialization: ['IT Infrastructure', 'Training Programs'],
    currentProjects: ['PROJ-MH-002'],
    allocatedBudget: 180000000,
    createdAt: new Date(),
    lastUpdated: new Date(),
    isActive: true
  },
  {
    eaCode: 'EA-UP-001',
    eaName: 'Lucknow Field Operations Unit 1',
    iaCode: 'IA-UP-001',
    stateCode: 'UP',
    complianceScore: 85,
    workforce: 178,
    location: { latitude: 26.8467, longitude: 80.9462, address: 'Lucknow, Uttar Pradesh' },
    contactPerson: 'Manoj Gupta',
    contactPhone: '+91-9876543216',
    contactEmail: 'ea.up.lucknow.001@field.com',
    specialization: ['Community Health Centers', 'Rural Healthcare'],
    currentProjects: ['PROJ-UP-001', 'PROJ-UP-003'],
    allocatedBudget: 320000000,
    createdAt: new Date(),
    lastUpdated: new Date(),
    isActive: true
  },
  {
    eaCode: 'EA-UP-002',
    eaName: 'Kanpur Field Operations Unit 1',
    iaCode: 'IA-UP-002',
    stateCode: 'UP',
    complianceScore: 91,
    workforce: 163,
    location: { latitude: 26.4499, longitude: 80.3319, address: 'Kanpur, Uttar Pradesh' },
    contactPerson: 'Deepika Sharma',
    contactPhone: '+91-9876543217',
    contactEmail: 'ea.up.kanpur.001@field.com',
    specialization: ['Medical Equipment', 'Capacity Building'],
    currentProjects: ['PROJ-UP-002'],
    allocatedBudget: 275000000,
    createdAt: new Date(),
    lastUpdated: new Date(),
    isActive: true
  }
];

// IA Fund Allocations data
const iaFundAllocations = [
  {
    iaCode: 'IA-MH-001',
    iaName: 'Mumbai Health Implementation Agency',
    eaCode: 'EA-MH-001',
    eaName: 'Mumbai Field Operations Unit 1',
    amount: 250000000,
    purpose: 'Hospital Infrastructure Development Phase 2',
    component: 'Infrastructure Development',
    fiscalYear: '2024-2025',
    validityPeriod: '2 years',
    remarks: 'Priority allocation for urgent infrastructure needs',
    status: 'Allocated',
    allocatedBy: 'ia-mh-001-user',
    allocatedDate: new Date('2024-09-15'),
    createdAt: new Date('2024-09-15'),
    lastUpdated: new Date('2024-09-15')
  },
  {
    iaCode: 'IA-MH-001',
    iaName: 'Mumbai Health Implementation Agency',
    eaCode: 'EA-MH-002',
    eaName: 'Mumbai Field Operations Unit 2',
    amount: 180000000,
    purpose: 'IT Infrastructure and Training Programs',
    component: 'IT Infrastructure',
    fiscalYear: '2024-2025',
    validityPeriod: '1 year',
    remarks: 'Focus on digital health infrastructure',
    status: 'Allocated',
    allocatedBy: 'ia-mh-001-user',
    allocatedDate: new Date('2024-09-20'),
    createdAt: new Date('2024-09-20'),
    lastUpdated: new Date('2024-09-20')
  },
  {
    iaCode: 'IA-UP-001',
    iaName: 'Lucknow Health Implementation Agency',
    eaCode: 'EA-UP-001',
    eaName: 'Lucknow Field Operations Unit 1',
    amount: 320000000,
    purpose: 'Rural Healthcare Center Development',
    component: 'Infrastructure Development',
    fiscalYear: '2024-2025',
    validityPeriod: '3 years',
    remarks: 'Rural area priority funding',
    status: 'Allocated',
    allocatedBy: 'ia-up-001-user',
    allocatedDate: new Date('2024-09-25'),
    createdAt: new Date('2024-09-25'),
    lastUpdated: new Date('2024-09-25')
  },
  {
    iaCode: 'IA-UP-002',
    iaName: 'Kanpur Health Implementation Agency',
    eaCode: 'EA-UP-002',
    eaName: 'Kanpur Field Operations Unit 1',
    amount: 275000000,
    purpose: 'Medical Equipment and Capacity Building',
    component: 'Medical Equipment',
    fiscalYear: '2024-2025',
    validityPeriod: '2 years',
    remarks: 'Equipment procurement and staff training',
    status: 'Allocated',
    allocatedBy: 'ia-up-002-user',
    allocatedDate: new Date('2024-10-01'),
    createdAt: new Date('2024-10-01'),
    lastUpdated: new Date('2024-10-01')
  }
];

// Projects data
const projectsData = [
  {
    projectId: 'PROJ-MH-001',
    projectName: 'Mumbai District Hospital Modernization',
    component: 'Infrastructure Development',
    stateCode: 'MH',
    iaCode: 'IA-MH-001',
    totalBudget: 500000000,
    approvedDate: new Date('2024-01-15'),
    expectedCompletion: new Date('2025-12-31'),
    status: 'Ongoing',
    subProjects: ['Hospital Building Renovation', 'Medical Equipment Installation'],
    beneficiaries: 250000,
    description: 'Comprehensive modernization of district hospital infrastructure',
    createdAt: new Date(),
    lastUpdated: new Date()
  },
  {
    projectId: 'PROJ-UP-001',
    projectName: 'Lucknow Primary Health Center Network',
    component: 'Primary Healthcare',
    stateCode: 'UP',
    iaCode: 'IA-UP-001',
    totalBudget: 750000000,
    approvedDate: new Date('2024-02-20'),
    expectedCompletion: new Date('2026-03-31'),
    status: 'Ongoing',
    subProjects: ['PHC Construction', 'Staff Training', 'Equipment Procurement'],
    beneficiaries: 500000,
    description: 'Establishing network of primary health centers in rural areas',
    createdAt: new Date(),
    lastUpdated: new Date()
  }
];

// Work Orders data
const workOrdersData = [
  {
    projectId: 'PROJ-MH-001',
    eaCode: 'EA-MH-001',
    iaCode: 'IA-MH-001',
    contractValue: 250000000,
    status: 'Active',
    nextMilestone: 'Foundation Completion',
    fundReleaseStatus: 'Released',
    component: 'Infrastructure Development',
    assignedDate: new Date('2024-03-01'),
    deadline: new Date('2024-12-31'),
    currentPhase: 'Phase 2',
    createdAt: new Date(),
    lastUpdated: new Date()
  },
  {
    projectId: 'PROJ-UP-001',
    eaCode: 'EA-UP-001',
    iaCode: 'IA-UP-001',
    contractValue: 375000000,
    status: 'Active',
    nextMilestone: 'Site Preparation',
    fundReleaseStatus: 'Pending',
    component: 'Primary Healthcare',
    assignedDate: new Date('2024-04-01'),
    deadline: new Date('2025-06-30'),
    currentPhase: 'Phase 1',
    createdAt: new Date(),
    lastUpdated: new Date()
  }
];

// Utilization Certificates data
const ucData = [
  {
    ucId: 'UC-MH-001-2024',
    iaCode: 'IA-MH-001',
    stateCode: 'MH',
    projectsCovered: ['PROJ-MH-001'],
    amountCertified: 125000000,
    status: 'Pending Approval',
    daysPending: 15,
    submissionDate: new Date('2024-09-15'),
    approvalDate: null,
    createdAt: new Date(),
    lastUpdated: new Date()
  },
  {
    ucId: 'UC-UP-001-2024',
    iaCode: 'IA-UP-001',
    stateCode: 'UP',
    projectsCovered: ['PROJ-UP-001'],
    amountCertified: 180000000,
    status: 'Approved',
    daysPending: 0,
    submissionDate: new Date('2024-08-20'),
    approvalDate: new Date('2024-09-05'),
    createdAt: new Date(),
    lastUpdated: new Date()
  }
];

// Evidence Submissions data
const evidenceData = [
  {
    projectId: 'PROJ-MH-001',
    eaCode: 'EA-MH-001',
    submissionDate: new Date(),
    evidenceType: 'Progress Photos',
    photos: ['foundation_work_1.jpg', 'foundation_work_2.jpg'],
    videos: [],
    description: 'Foundation work progress documentation',
    geoLocation: { latitude: 19.0760, longitude: 72.8777 },
    status: 'Approved',
    reviewedBy: 'IA-MH-001',
    createdAt: new Date()
  },
  {
    projectId: 'PROJ-UP-001',
    eaCode: 'EA-UP-001',
    submissionDate: new Date(),
    evidenceType: 'Site Survey',
    photos: ['site_survey_1.jpg'],
    videos: ['site_walkthrough.mp4'],
    description: 'Initial site survey and planning documentation',
    geoLocation: { latitude: 26.8467, longitude: 80.9462 },
    status: 'Under Review',
    reviewedBy: null,
    createdAt: new Date()
  }
];

// Alerts data
const alertsData = [
  {
    fromRole: 'EA',
    toRole: 'IA',
    recipientId: 'IA-MH-001',
    message: 'Project milestone completed - Foundation work finished ahead of schedule',
    timestamp: new Date(),
    priority: 'Medium',
    status: 'Unread',
    relatedProjectId: 'PROJ-MH-001',
    createdAt: new Date()
  },
  {
    fromRole: 'IA',
    toRole: 'STATE',
    recipientId: 'state.mh@govt.in',
    message: 'Utilization Certificate submitted for approval - UC-MH-001-2024',
    timestamp: new Date(),
    priority: 'High',
    status: 'Unread',
    relatedProjectId: null,
    createdAt: new Date()
  }
];

async function seedDatabase() {
  try {
    console.log('Starting database seeding...');

    // 1. Create Firebase Auth users and Firestore user documents
    console.log('\n1. Creating user accounts...');
    for (const userData of demoUsers) {
      try {
        console.log(`Creating user: ${userData.email}`);
        const userCredential = await createUserWithEmailAndPassword(auth, userData.email, userData.password);
        const uid = userCredential.user.uid;
        
        // Create user document in Firestore
        await setDoc(doc(db, 'users', uid), {
          uid,
          email: userData.email,
          role: userData.role,
          displayName: userData.displayName,
          stateCode: userData.stateCode,
          iaCode: userData.iaCode,
          eaCode: userData.eaCode,
          createdAt: new Date(),
          lastUpdated: new Date()
        });
        
        console.log(`✓ Created user: ${userData.email}`);
      } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
          console.log(`- User already exists: ${userData.email}`);
        } else {
          console.error(`Error creating user ${userData.email}:`, error.message);
        }
      }
    }

    // 2. Seed States collection
    console.log('\n2. Seeding states collection...');
    for (const state of statesData) {
      await setDoc(doc(db, 'states', state.stateCode), state);
      console.log(`✓ Created state: ${state.stateName}`);
    }

    // 3. Seed Implementing Agencies collection
    console.log('\n3. Seeding implementing agencies collection...');
    for (const ia of iaData) {
      await setDoc(doc(db, 'implementingAgencies', ia.iaCode), ia);
      console.log(`✓ Created IA: ${ia.iaName}`);
    }

    // 4. Seed Executing Agencies collection
    console.log('\n4. Seeding executing agencies collection...');
    for (const ea of eaData) {
      await setDoc(doc(db, 'executingAgencies', ea.eaCode), ea);
      console.log(`✓ Created EA: ${ea.eaName}`);
    }

    // 5. Seed Projects collection
    console.log('\n5. Seeding projects collection...');
    for (const project of projectsData) {
      await setDoc(doc(db, 'projects', project.projectId), project);
      console.log(`✓ Created project: ${project.projectName}`);
    }

    // 6. Seed Work Orders collection
    console.log('\n6. Seeding work orders collection...');
    for (const workOrder of workOrdersData) {
      await addDoc(collection(db, 'workOrders'), workOrder);
      console.log(`✓ Created work order for project: ${workOrder.projectId}`);
    }

    // 7. Seed Utilization Certificates collection
    console.log('\n7. Seeding utilization certificates collection...');
    for (const uc of ucData) {
      await setDoc(doc(db, 'utilizationCertificates', uc.ucId), uc);
      console.log(`✓ Created UC: ${uc.ucId}`);
    }

    // 8. Seed IA Fund Allocations collection
    console.log('\n8. Seeding IA fund allocations collection...');
    for (const allocation of iaFundAllocations) {
      await addDoc(collection(db, 'iaFundAllocations'), allocation);
      console.log(`✓ Created IA fund allocation: ${allocation.iaCode} → ${allocation.eaCode}`);
    }

    // 9. Seed Evidence Submissions collection
    console.log('\n9. Seeding evidence submissions collection...');
    for (const evidence of evidenceData) {
      await addDoc(collection(db, 'evidenceSubmissions'), evidence);
      console.log(`✓ Created evidence submission for project: ${evidence.projectId}`);
    }

    // 10. Seed Alerts collection
    console.log('\n10. Seeding alerts collection...');
    for (const alert of alertsData) {
      await addDoc(collection(db, 'alerts'), alert);
      console.log(`✓ Created alert: ${alert.message.substring(0, 50)}...`);
    }

    console.log('\n🎉 Database seeding completed successfully!');
    console.log('\nDemo login credentials:');
    demoUsers.forEach(user => {
      console.log(`${user.role}: ${user.email} / password123`);
    });

  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

seedDatabase();