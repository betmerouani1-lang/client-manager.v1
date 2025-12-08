#!/usr/bin/env node

/**
 * Build Manager - Tracks progress and allows resumption
 * 
 * Usage:
 *   node scripts/build-manager.js status    - Show current progress
 *   node scripts/build-manager.js resume    - Resume from last step
 *   node scripts/build-manager.js reset     - Reset progress and start over
 *   node scripts/build-manager.js step <name> - Mark step as complete
 */

const fs = require('fs');
const path = require('path');

const PROGRESS_FILE = path.join(__dirname, '..', '.build-progress.json');
const BUILD_DIR = 'c:\\project-manager-build';

class BuildManager {
    constructor() {
        this.loadProgress();
    }

    loadProgress() {
        try {
            const data = fs.readFileSync(PROGRESS_FILE, 'utf8');
            this.progress = JSON.parse(data);
        } catch (error) {
            console.error('❌ Could not load progress file:', error.message);
            process.exit(1);
        }
    }

    saveProgress() {
        fs.writeFileSync(PROGRESS_FILE, JSON.stringify(this.progress, null, 2));
        console.log('✅ Progress saved');
    }

    showStatus() {
        console.log('\n📊 BUILD PROGRESS STATUS\n');
        console.log(`Build Directory: ${this.progress.buildDirectory}`);
        console.log(`Started: ${this.progress.buildStarted}`);
        console.log(`Current Phase: ${this.progress.currentPhase}\n`);

        Object.entries(this.progress.phases).forEach(([phaseId, phase]) => {
            const icon = phase.status === 'completed' ? '✅' :
                phase.status === 'in-progress' ? '🔄' : '⏳';
            console.log(`${icon} ${phase.name} (${phase.status})`);

            phase.steps.forEach(step => {
                const completed = this.progress.completedSteps.includes(step);
                const stepIcon = completed ? '  ✓' : '  ○';
                console.log(`${stepIcon} ${step}`);
            });
            console.log('');
        });

        console.log(`\nCompleted Steps: ${this.progress.completedSteps.length}`);
        console.log(`Total Steps: ${this.getTotalSteps()}`);

        const percentage = Math.round(
            (this.progress.completedSteps.length / this.getTotalSteps()) * 100
        );
        console.log(`Progress: ${percentage}%\n`);
    }

    getTotalSteps() {
        return Object.values(this.progress.phases)
            .reduce((total, phase) => total + phase.steps.length, 0);
    }

    markStepComplete(stepName) {
        if (!this.progress.completedSteps.includes(stepName)) {
            this.progress.completedSteps.push(stepName);
            console.log(`✅ Marked step as complete: ${stepName}`);

            // Update phase status
            this.updatePhaseStatus();
            this.saveProgress();
        } else {
            console.log(`ℹ️  Step already completed: ${stepName}`);
        }
    }

    updatePhaseStatus() {
        Object.entries(this.progress.phases).forEach(([phaseId, phase]) => {
            const allStepsComplete = phase.steps.every(step =>
                this.progress.completedSteps.includes(step)
            );

            if (allStepsComplete && phase.status !== 'completed') {
                phase.status = 'completed';
                console.log(`🎉 Phase completed: ${phase.name}`);

                // Move to next phase
                const phaseIds = Object.keys(this.progress.phases);
                const currentIndex = phaseIds.indexOf(phaseId);
                if (currentIndex < phaseIds.length - 1) {
                    const nextPhaseId = phaseIds[currentIndex + 1];
                    this.progress.phases[nextPhaseId].status = 'in-progress';
                    this.progress.currentPhase = nextPhaseId;
                    console.log(`➡️  Moving to next phase: ${this.progress.phases[nextPhaseId].name}`);
                }
            }
        });
    }

    getNextStep() {
        const currentPhase = this.progress.phases[this.progress.currentPhase];
        if (!currentPhase) {
            console.log('❌ Invalid current phase');
            return null;
        }

        const nextStep = currentPhase.steps.find(step =>
            !this.progress.completedSteps.includes(step)
        );

        return nextStep || null;
    }

    resume() {
        console.log('\n🔄 RESUMING BUILD\n');

        const nextStep = this.getNextStep();
        if (nextStep) {
            console.log(`Next step to complete: ${nextStep}`);
            console.log(`Phase: ${this.progress.phases[this.progress.currentPhase].name}\n`);
            console.log('Run the appropriate build command for this step.');
            console.log('After completion, run: node scripts/build-manager.js step ' + nextStep);
        } else {
            console.log('✅ All steps in current phase are complete!');
            this.showStatus();
        }
    }

    reset() {
        console.log('\n⚠️  RESETTING BUILD PROGRESS\n');
        this.progress.completedSteps = [];
        this.progress.currentPhase = '1-setup';

        Object.values(this.progress.phases).forEach(phase => {
            phase.status = 'pending';
        });
        this.progress.phases['1-setup'].status = 'in-progress';

        this.saveProgress();
        console.log('✅ Progress reset. Starting from beginning.\n');
    }
}

// CLI Interface
const manager = new BuildManager();
const command = process.argv[2];
const arg = process.argv[3];

switch (command) {
    case 'status':
        manager.showStatus();
        break;

    case 'resume':
        manager.resume();
        break;

    case 'reset':
        manager.reset();
        break;

    case 'step':
        if (!arg) {
            console.error('❌ Please provide step name: node scripts/build-manager.js step <name>');
            process.exit(1);
        }
        manager.markStepComplete(arg);
        manager.showStatus();
        break;

    default:
        console.log('Usage:');
        console.log('  node scripts/build-manager.js status    - Show current progress');
        console.log('  node scripts/build-manager.js resume    - Resume from last step');
        console.log('  node scripts/build-manager.js reset     - Reset and start over');
        console.log('  node scripts/build-manager.js step <name> - Mark step as complete');
        break;
}
