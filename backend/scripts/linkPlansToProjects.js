// Script to link existing plans to their projects
const mongoose = require('mongoose');

async function linkPlans() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/client-manager');
    console.log('Connected to MongoDB (client-manager)');

    // Use raw collection access
    const db = mongoose.connection.db;
    
    // Get all projects
    const allProjects = await db.collection('projects').find({}).toArray();
    console.log(`\nTotal projects in DB: ${allProjects.length}`);
    
    // Show all projects
    allProjects.forEach(p => {
      console.log(`  - ${p.name} | Code: ${p.generatedPlanCode || 'NONE'}`);
    });

    // Find projects with generatedPlanCode
    const projects = allProjects.filter(p => p.generatedPlanCode && p.generatedPlanCode.trim());
    
    console.log(`\nProjects with plan codes: ${projects.length}\n`);

    const Plan = require('../models/Plan');
    let linked = 0;
    let alreadyLinked = 0;
    let notFound = 0;

    for (const p of projects) {
      console.log(`Project: ${p.name}`);
      console.log(`  Code: ${p.generatedPlanCode}`);
      
      // Find matching plan by generatedCode
      const plan = await Plan.findOne({ generatedCode: p.generatedPlanCode });
      
      if (plan) {
        if (!plan.projectId) {
          // Link plan to project
          plan.projectId = p._id;
          plan.projectName = p.name;
          await plan.save();
          console.log(`  ✅ Linked to project!`);
          linked++;
        } else {
          console.log(`  ⏭️ Already linked`);
          alreadyLinked++;
        }
      } else {
        console.log(`  ❌ Plan document not found in Plans collection`);
        notFound++;
      }
      console.log('');
    }

    console.log('='.repeat(40));
    console.log(`Summary:`);
    console.log(`  Newly linked: ${linked}`);
    console.log(`  Already linked: ${alreadyLinked}`);
    console.log(`  Plans not found: ${notFound}`);
    
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

linkPlans();
