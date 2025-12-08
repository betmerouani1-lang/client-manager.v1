#!/usr/bin/env node

/**
 * Master Build Script
 * Orchestrates the entire build process
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PROGRESS_FILE = path.join(__dirname, '..', '.build-progress.json');

function loadProgress() {
    const data = fs.readFileSync(PROGRESS_FILE, 'utf8');
    return JSON.parse(data);
}

function runPhase(phaseScript, phaseName) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🚀 ${phaseName}`);
    console.log(`${'='.repeat(60)}\n`);

    try {
        execSync(`node ${phaseScript}`, { stdio: 'inherit', cwd: path.join(__dirname, '..') });
        return true;
    } catch (error) {
        console.error(`\n❌ Phase failed: ${phaseName}`);
        console.error('Error:', error.message);
        return false;
    }
}

function markPhaseStepsComplete(phaseId) {
    const progress = loadProgress();
    const phase = progress.phases[phaseId];

    if (!phase) return;

    phase.steps.forEach(step => {
        if (!progress.completedSteps.includes(step)) {
            execSync(`node scripts/build-manager.js step ${step}`, {
                stdio: 'inherit',
                cwd: path.join(__dirname, '..')
            });
        }
    });
}

async function main() {
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║  BET.Merouani Manager - Portable Installer Build          ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    const progress = loadProgress();
    console.log(`📊 Current Progress: ${progress.completedSteps.length}/32 steps (${Math.round((progress.completedSteps.length / 32) * 100)}%)\n`);

    // Phase 1: Setup
    if (progress.phases['1-setup'].status !== 'completed') {
        if (!runPhase('scripts/phase1-setup.js', 'Phase 1: Setup Build Environment')) {
            process.exit(1);
        }
        markPhaseStepsComplete('1-setup');
    } else {
        console.log('✅ Phase 1: Setup (already completed)');
    }

    // Phase 2: Download Runtimes
    if (progress.phases['2-download-runtimes'].status !== 'completed') {
        console.log('\n⚠️  Phase 2 will download ~150MB of files (Node.js + MongoDB)');
        console.log('This may take several minutes depending on your internet speed.\n');

        if (!runPhase('scripts/phase2-download-runtimes.js', 'Phase 2: Download Runtimes')) {
            console.error('\n💡 Tip: You can resume by running: npm run build:portable');
            process.exit(1);
        }
        markPhaseStepsComplete('2-download-runtimes');
    } else {
        console.log('✅ Phase 2: Download Runtimes (already completed)');
    }

    // Phase 3: Prepare Backend
    if (progress.phases['3-prepare-backend'].status !== 'completed') {
        if (!runPhase('scripts/phase3-prepare-backend.js', 'Phase 3: Prepare Backend')) {
            process.exit(1);
        }
        markPhaseStepsComplete('3-prepare-backend');
    } else {
        console.log('✅ Phase 3: Prepare Backend (already completed)');
    }

    // Phase 4: Prepare Frontend
    if (progress.phases['4-prepare-frontend'].status !== 'completed') {
        if (!runPhase('scripts/phase4-prepare-frontend.js', 'Phase 4: Prepare Frontend')) {
            process.exit(1);
        }
        markPhaseStepsComplete('4-prepare-frontend');
    } else {
        console.log('✅ Phase 4: Prepare Frontend (already completed)');
    }

    // Phase 5: Create Launchers
    // Always run Phase 5 to ensure latest launcher scripts are used
    console.log('\n🔄 Forcing Phase 5 execution to ensure latest launchers...');
    if (!runPhase('scripts/phase5-create-launchers.js', 'Phase 5: Create Launchers')) {
        process.exit(1);
    }
    markPhaseStepsComplete('5-create-launchers');

    // Phase 6: Build Installer
    // Always run Phase 6 to ensure installer is rebuilt
    console.log('\n🔄 Forcing Phase 6 execution to ensure installer is rebuilt...');
    if (!runPhase('scripts/phase6-build-installer.js', 'Phase 6: Build Installer')) {
        process.exit(1);
    }
    markPhaseStepsComplete('6-build-installer');

    // Phase 3-7 will be added as we create them
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║  Build Progress Saved                                      ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    console.log('✅ All completed phases saved!');
    console.log('\nTo check progress: npm run build:status');
    console.log('To resume build: npm run build:portable');
    console.log('\n📍 Build directory: c:\\project-manager-build');
}

main().catch(error => {
    console.error('\n❌ Build failed:', error.message);
    console.log('\n💡 Progress has been saved. You can resume with: npm run build:portable');
    process.exit(1);
});
