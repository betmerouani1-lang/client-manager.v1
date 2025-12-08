// middleware/upload.js
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { getAppPath, paths } = require('../utils/paths');
const { getClientStoragePath, ensureDirectoryExists } = require(getAppPath('config/storageStructure'));
const Client = require(path.join(paths.models, 'Client'));

const storage = multer.diskStorage({
  destination: async function (req, file, cb) {
    try {
      const clientId = req.params.id;
      
      if (!clientId) {
        return cb(new Error('Client ID is required'), null);
      }
      
      // Find client to get firstName, lastName, and id
      const client = await Client.findById(clientId);
      
      if (!client) {
        console.error('Client not found:', clientId);
        return cb(new Error('Client not found'), null);
      }
      
      console.log('Found client:', `${client.firstName} ${client.lastName}`);
      
      // Get client storage path using centralized function
      const folder = getClientStoragePath(
        client._id,
        client.firstName || client.name,
        client.lastName || client.surname
      );
      
      // Ensure directory exists
      ensureDirectoryExists(folder);
      
      console.log('Upload destination:', folder);
      cb(null, folder);
    } catch (err) {
      console.error("Upload destination error:", err);
      cb(err, null);
    }
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

// Define allowed file types
const allowedFileTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
  'image/jpeg',
  'image/png'
];

const fileFilter = (req, file, cb) => {
  if (allowedFileTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, Word, Excel, and image files are allowed.'), false);
  }
};

const upload = multer({ 
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
    fieldSize: 100 * 1024 * 1024 // 100MB limit for form fields
  }
});

module.exports = upload;