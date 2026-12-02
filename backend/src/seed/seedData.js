/**
 * Sample Seed Script for Initial Testing Only
 * Usage: npm run seed (from backend/)
 */
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Lead = require('../models/Lead');

async function seedDatabase() {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    await Lead.deleteMany({});
    await User.deleteMany({});

    const users = await User.create([
      {
        name: 'Aarav Mehta',
        email: 'admin@leadflowcrm.com',
        password: 'Password123!',
        role: 'admin',
        phone: '+1 415-555-0101',
        department: 'Revenue Operations',
      },
      {
        name: 'Priya Sharma',
        email: 'priya@leadflowcrm.com',
        password: 'Password123!',
        role: 'sales',
        phone: '+1 415-555-0102',
        department: 'Enterprise Sales',
      },
      {
        name: 'Daniel Brooks',
        email: 'daniel@leadflowcrm.com',
        password: 'Password123!',
        role: 'sales',
        phone: '+1 415-555-0103',
        department: 'Mid-Market Sales',
      },
      {
        name: 'Elena Rostova',
        email: 'elena@leadflowcrm.com',
        password: 'Password123!',
        role: 'sales',
        phone: '+1 415-555-0104',
        department: 'Inbound Sales',
      },
    ]);

    const [admin, priya, daniel, elena] = users;

    const sampleLeads = [
      {
        customerName: 'Marcus Vance',
        email: 'mvance@apexcloud.io',
        phone: '+1 212-555-0148',
        companyName: 'Apex Cloud Technologies',
        companySize: 'enterprise',
        industry: 'Cloud Infrastructure',
        jobTitle: 'VP of Engineering',
        source: 'Website',
        requirements: 'Enterprise CRM deployment for 250 sales seats with SSO and API sync.',
        budget: 65000,
        interestLevel: 'urgent',
        engagementLevel: 'high',
        status: 'Qualified',
        assignedTo: priya._id,
        assignedBy: admin._id,
        assignedAt: new Date(),
        createdBy: admin._id,
      },
      {
        customerName: 'Sophia Chen',
        email: 'schen@northstarlogistics.com',
        phone: '+1 312-555-0192',
        companyName: 'Northstar Logistics',
        companySize: 'mid_market',
        industry: 'Supply Chain',
        jobTitle: 'Director of Operations',
        source: 'Referral',
        requirements: 'Lead tracking and automated scoring across regional dispatch centers.',
        budget: 28000,
        interestLevel: 'high',
        engagementLevel: 'high',
        status: 'Converted',
        convertedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        assignedTo: priya._id,
        assignedBy: admin._id,
        assignedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        createdBy: admin._id,
      },
      {
        customerName: 'Liam O’Connor',
        email: 'liam@brightpathhealth.org',
        phone: '+1 617-555-0174',
        companyName: 'BrightPath Health',
        companySize: 'mid_market',
        industry: 'Healthcare',
        jobTitle: 'Head of Partnerships',
        source: 'Event',
        requirements: 'HIPAA-conscious intake pipeline and team assignment workflows.',
        budget: 19500,
        interestLevel: 'high',
        engagementLevel: 'medium',
        status: 'Contacted',
        assignedTo: daniel._id,
        assignedBy: admin._id,
        assignedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        createdBy: priya._id,
      },
      {
        customerName: 'Nadia Al-Mansoor',
        email: 'nadia@lumina-retail.co',
        phone: '+1 646-555-0115',
        companyName: 'Lumina Retail Group',
        companySize: 'smb',
        industry: 'E-commerce',
        jobTitle: 'Growth Manager',
        source: 'Social Media',
        requirements: 'Track inbound social ad inquiries and measure campaign conversion rates.',
        budget: 8500,
        interestLevel: 'medium',
        engagementLevel: 'high',
        status: 'Converted',
        convertedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        assignedTo: elena._id,
        assignedBy: admin._id,
        assignedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
        createdBy: elena._id,
      },
      {
        customerName: 'Carlos Rivera',
        email: 'crivera@solarisenergy.com',
        phone: '+1 512-555-0163',
        companyName: 'Solaris Energy Partners',
        companySize: 'smb',
        industry: 'Clean Energy',
        jobTitle: 'Sales Director',
        source: 'Email Campaign',
        requirements: 'Centralized lead capture from regional landing pages.',
        budget: 12000,
        interestLevel: 'medium',
        engagementLevel: 'medium',
        status: 'New',
        assignedTo: null,
        createdBy: admin._id,
      },
      {
        customerName: 'Hannah Abbott',
        email: 'hannah@vervecreative.studio',
        phone: '+1 415-555-0188',
        companyName: 'Verve Creative Studio',
        companySize: 'startup',
        industry: 'Design Agency',
        jobTitle: 'Founder',
        source: 'Website',
        requirements: 'Simple CRM to capture client inquiries and track proposals.',
        budget: 2400,
        interestLevel: 'medium',
        engagementLevel: 'low',
        status: 'Contacted',
        assignedTo: daniel._id,
        assignedBy: admin._id,
        assignedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        createdBy: daniel._id,
      },
      {
        customerName: 'Trevor Jenkins',
        email: 'tjenkins@oakwoodbuild.com',
        phone: '+1 303-555-0129',
        companyName: 'Oakwood Builders',
        companySize: 'smb',
        industry: 'Construction',
        jobTitle: 'Estimator',
        source: 'Cold Call',
        requirements: 'Requested basic pricing brochure for next quarter.',
        budget: 800,
        interestLevel: 'low',
        engagementLevel: 'low',
        status: 'Lost',
        lostReason: 'Selected an industry-specific legacy ERP tool.',
        assignedTo: elena._id,
        assignedBy: admin._id,
        assignedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
        createdBy: elena._id,
      },
      {
        customerName: 'Ananya Patel',
        email: 'ananya@finbridge.ai',
        phone: '+1 650-555-0155',
        companyName: 'FinBridge AI',
        companySize: 'enterprise',
        industry: 'FinTech',
        jobTitle: 'Chief Revenue Officer',
        source: 'Partner',
        requirements: 'Multi-team lead scoring, executive reporting, and conversion funnel tracking.',
        budget: 55000,
        interestLevel: 'urgent',
        engagementLevel: 'high',
        status: 'New',
        assignedTo: null,
        createdBy: admin._id,
      },
      {
        customerName: 'Derek Holloway',
        email: 'derek@hollowayconsulting.net',
        phone: '+1 206-555-0137',
        companyName: 'Holloway Consulting',
        companySize: 'solo',
        industry: 'Advisory',
        jobTitle: 'Principal Consultant',
        source: 'Other',
        requirements: 'Exploring options for solo consulting pipeline.',
        budget: 0,
        interestLevel: 'low',
        engagementLevel: 'none',
        status: 'New',
        assignedTo: null,
        createdBy: elena._id,
      },
    ];

    for (const item of sampleLeads) {
      await Lead.create({
        ...item,
        activities: [
          {
            action: 'Lead Created',
            description: `Seeded sample lead from ${item.source}`,
            performedBy: admin._id,
            performedByName: admin.name,
          },
        ],
      });
    }

    console.log(`Seeded ${users.length} users and ${sampleLeads.length} leads successfully.`);
    console.log('Sample Admin Login: admin@leadflowcrm.com / Password123!');
    console.log('Sample Sales Login: priya@leadflowcrm.com / Password123!');
  } catch (error) {
    console.error('Seed error:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
