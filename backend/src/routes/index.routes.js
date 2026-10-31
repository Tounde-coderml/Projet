const express = require('express');
const router = express.Router();

router.get('/Sante', (req, res)=>{
    res.status(200).json({
        status : 'sucess',
        message : 'API Operationnelle'

    });
});
module.exports = router;