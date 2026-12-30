'use strict';
const {handle,storage}=require('../admin/access.cjs');
module.exports=(req,res)=>handle(req,res,process.env,
 async()=>storage(await import('@vercel/blob')),require('../admin/demo.cjs'));
