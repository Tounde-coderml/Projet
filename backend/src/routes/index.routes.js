const express = require('express');
const router = express.Router();

router.get('/sante', (req, res)=>{
    res.status(200).json({
        status : 'success',
        message : 'API Operationnelle'

    });
});
module.exports = router;