const bcrypt = require('bcrypt');

/**
 * Generate realistic test data for various entities
 */

// French first names
const firstNames = [
    'Jean', 'Marie', 'Pierre', 'Sophie', 'Luc', 'Isabelle', 'François',
    'Nathalie', 'Michel', 'Catherine', 'Philippe', 'Sylvie', 'Alain',
    'Martine', 'Bernard', 'Christine', 'Jacques', 'Monique', 'André',
    'Françoise', 'René', 'Nicole', 'Claude', 'Jacqueline', 'Daniel'
];

// French last names
const lastNames = [
    'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard',
    'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent',
    'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux',
    'Vincent', 'Fournier', 'Morel', 'Girard', 'André', 'Mercier'
];

// Algerian cities
const cities = [
    'Alger', 'Oran', 'Constantine', 'Annaba', 'Blida', 'Batna',
    'Djelfa', 'Sétif', 'Sidi Bel Abbès', 'Biskra', 'Tébessa',
    'El Oued', 'Skikda', 'Tiaret', 'Béjaïa', 'Tlemcen', 'Béchar',
    'Mostaganem', 'Bordj Bou Arréridj', 'Chlef', 'Médéa', 'Tizi Ouzou'
];

// Street types
const streetTypes = ['Rue', 'Avenue', 'Boulevard', 'Place', 'Impasse', 'Allée'];

// Company types
const companyTypes = ['SARL', 'EURL', 'SPA', 'SNC', 'Entreprise Individuelle'];

// Project types
const projectTypes = [
    'Villa Individuelle',
    'Immeuble Résidentiel',
    'Complexe Commercial',
    'Bureau Administratif',
    'Usine Industrielle',
    'École',
    'Centre de Santé',
    'Mosquée',
    'Parking',
    'Rénovation'
];

/**
 * Generate random element from array
 */
const randomElement = (array) => array[Math.floor(Math.random() * array.length)];

/**
 * Generate random number between min and max
 */
const randomNumber = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/**
 * Generate random date between start and end
 */
const randomDate = (start, end) => {
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

/**
 * Generate random phone number (Algerian format)
 */
const randomPhone = () => {
    const prefixes = ['05', '06', '07'];
    const prefix = randomElement(prefixes);
    const number = randomNumber(10000000, 99999999);
    return `${prefix}${number}`;
};

/**
 * Generate random email
 */
const randomEmail = (firstName, lastName) => {
    const domains = ['gmail.com', 'yahoo.fr', 'outlook.com', 'hotmail.fr'];
    const name = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`;
    return `${name}@${randomElement(domains)}`;
};

/**
 * Generate test user data
 */
const generateUser = async (role = 'admin', customData = {}) => {
    const firstName = randomElement(firstNames);
    const lastName = randomElement(lastNames);
    const hashedPassword = await bcrypt.hash('password123', 10);

    const baseUser = {
        email: customData.email || randomEmail(firstName, lastName),
        role: role,
        firstName: firstName,
        lastName: lastName,
        phone: randomPhone(),
        isActive: true,
        ...customData
    };

    if (role === 'architect') {
        return {
            ...baseUser,
            password: hashedPassword,
        };
    } else if (role === 'admin') {
        return {
            ...baseUser,
            password: hashedPassword
        };
    }

    return {
        ...baseUser,
        username: customData.username || `${firstName.toLowerCase()}${randomNumber(1, 999)}`,
        password: hashedPassword
    };
};

/**
 * Generate test client data
 */
const generateClient = (customData = {}) => {
    const firstName = randomElement(firstNames);
    const lastName = randomElement(lastNames);

    return {
        firstName: firstName,
        lastName: lastName,
        phone: randomPhone(),
        email: randomEmail(firstName, lastName),
        wilaya: randomElement(cities),
        category: randomElement(['regular', 'vip', 'corporate']),
        tags: ['test', 'generated'],
        notes: `Client de test généré automatiquement`,
        status: 'active',
        ...customData
    };
};

/**
 * Generate test project data
 */
const generateProject = (clientId, customData = {}) => {
    const projectType = randomElement(projectTypes);
    const startDate = randomDate(new Date(2024, 0, 1), new Date(2024, 11, 31));
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + randomNumber(3, 18));

    return {
        nom: `${projectType} - ${randomElement(cities)}`,
        client: clientId,
        type: projectType,
        adresse: `${randomNumber(1, 200)} ${randomElement(streetTypes)} ${randomElement(lastNames)}`,
        ville: randomElement(cities),
        surface: randomNumber(100, 5000),
        budget: randomNumber(1000000, 50000000),
        dateDebut: startDate,
        dateFin: endDate,
        statut: randomElement(['En cours', 'Terminé', 'En attente', 'Annulé']),
        description: `Projet de ${projectType.toLowerCase()} situé à ${randomElement(cities)}`,
        notes: 'Projet généré pour tests automatiques',
        ...customData
    };
};

/**
 * Generate test architect data
 */
const generateArchitect = (customData = {}) => {
    const firstName = randomElement(firstNames);
    const lastName = randomElement(lastNames);
    const hireDate = randomDate(new Date(2020, 0, 1), new Date(2024, 0, 1));

    return {
        nom: lastName,
        prenom: firstName,
        telephone: randomPhone(),
        email: randomEmail(firstName, lastName),
        adresse: `${randomNumber(1, 200)} ${randomElement(streetTypes)} ${randomElement(lastNames)}`,
        ville: randomElement(cities),
        specialite: randomElement(['Architecture', 'Génie Civil', 'Urbanisme', 'Design Intérieur']),
        dateEmbauche: hireDate,
        salaire: randomNumber(50000, 200000),
        statut: 'Actif',
        notes: 'Architecte généré pour tests',
        ...customData
    };
};

/**
 * Generate test payment data
 */
const generatePayment = (projectId, customData = {}) => {
    return {
        projet: projectId,
        montant: randomNumber(10000, 1000000),
        date: randomDate(new Date(2024, 0, 1), new Date()),
        type: randomElement(['Acompte', 'Paiement partiel', 'Solde']),
        methode: randomElement(['Virement', 'Chèque', 'Espèces', 'Carte bancaire']),
        reference: `PAY-${randomNumber(1000, 9999)}`,
        statut: randomElement(['Validé', 'En attente', 'Annulé']),
        notes: 'Paiement généré pour tests',
        ...customData
    };
};

/**
 * Generate test document metadata
 */
const generateDocument = (projectId, customData = {}) => {
    const categories = ['Plan', 'Devis', 'Facture', 'Photo', 'Rapport', 'Contrat'];

    return {
        projet: projectId,
        nom: `Document_${randomNumber(1000, 9999)}.pdf`,
        categorie: randomElement(categories),
        type: randomElement(['PDF', 'Image', 'Excel', 'Word']),
        taille: randomNumber(100000, 5000000),
        dateUpload: randomDate(new Date(2024, 0, 1), new Date()),
        uploadePar: 'Test User',
        description: 'Document généré pour tests',
        ...customData
    };
};

/**
 * Generate test suivis chantier data
 */
const generateSuivisChantier = (projectId, customData = {}) => {
    return {
        projet: projectId,
        date: randomDate(new Date(2024, 0, 1), new Date()),
        titre: `Suivi ${randomElement(['Fondations', 'Gros œuvre', 'Second œuvre', 'Finitions'])}`,
        description: 'Avancement des travaux selon planning',
        avancement: randomNumber(0, 100),
        statut: randomElement(['En cours', 'Terminé', 'En retard', 'Suspendu']),
        observations: 'Observations générées pour tests',
        photos: [],
        ...customData
    };
};

/**
 * Generate multiple entities
 */
const generateMultiple = (generator, count, ...args) => {
    return Promise.all(
        Array.from({ length: count }, () => generator(...args))
    );
};

/**
 * Create complete test scenario with related data
 */
const generateCompleteScenario = async () => {
    // Create users
    const admin = await generateUser('admin', { username: 'admin_test' });
    const director = await generateUser('director', { username: 'director_test' });
    const architect = await generateUser('architect', { username: 'architect_test' });

    // Create clients
    const clients = await generateMultiple(generateClient, 5);

    // Create projects for clients
    const projects = clients.map(client =>
        generateProject(client._id || 'client_id')
    );

    // Create architects
    const architects = await generateMultiple(generateArchitect, 3);

    // Create payments for projects
    const payments = projects.map(project =>
        generatePayment(project._id || 'project_id')
    );

    return {
        users: [admin, director, architect],
        clients,
        projects,
        architects,
        payments
    };
};

module.exports = {
    // Generators
    generateUser,
    generateClient,
    generateProject,
    generateArchitect,
    generatePayment,
    generateDocument,
    generateSuivisChantier,
    generateMultiple,
    generateCompleteScenario,

    // Utilities
    randomElement,
    randomNumber,
    randomDate,
    randomPhone,
    randomEmail,

    // Constants
    firstNames,
    lastNames,
    cities,
    projectTypes,
    companyTypes
};
