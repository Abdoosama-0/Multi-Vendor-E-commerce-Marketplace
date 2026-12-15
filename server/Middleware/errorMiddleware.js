// Central error handling for the server


// Registers the error handler on the Express app
module.exports=(app)=>{

// Logs the error and responds with a suitable status and message
app.use((err, req, res, next) => {

   
    let firstStackLine = "unknown location";
    if (err.stack) {
        const lines = err.stack.split('\n');
        if (lines.length > 1) {
            firstStackLine = lines[1].trim();
        }
    }
  
    console.error(`${err.name}: ${err.message}`);
    console.error(`${firstStackLine}`);
  
    if (err.name === 'MulterError' || err.message === 'Only image files are allowed') {
        return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 5MB)' : err.message })
    }
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' })

    res.status(500).json({
        
        message: "Internal Server Error",
       
    });
  });
  

}