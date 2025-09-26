const express = require('express');
const router = express.Router();
const { success, requestError } = require('../utils/resStatusCode')
const uploadPhoto = require('../middleware/photo_upload')
const Photo = require('../mongodb/models/Photo');
const path = require('path')
const fs = require('fs')
const multer = require('multer'); // 仅解析表单，不存储文件
const uploadMiddleware = require('../middleware/articlePhoto_upload')
// const tempChunkUpload = multer({ dest: 'tmp_chunks/' });

// 处理包含文件上传的表单-创建相册
router.post('/upload', uploadMiddleware.single('file'), async (req, res) => {
    try {
      const { name, desc, userId, type } = req.body;
      const cover = req.file.filename;
      url = `${process.env.PROTOCOL}://${process.env.HOST}:${process.env.PORT}/uploads/${userId}/temp/${cover}`;
    //   const albumData = {
    //     name,
    //     desc,
    //     userId,
    //     type,
    //     cover
    //   };
    //   const album = new Album(albumData);
    //   await album.save();
      res.status(201).json(success('图片成功', {url}));
    } catch (err) {
      res.status(400).json(requestError('图片上传失败', err.message));
    }
  });




// 照片hash查重
router.get('/check_hash', async (req, res) => {
  const { hash, albumId } = req.query;
  const exists = await Photo.findOne({ hash, albumId });
  if (exists) {
    return res.json({ exists: true });
  } else {
    return res.json({ exists: false });
  }
});

// 根据_id删除图片
router.delete('/del', async (req, res) => {
  const { userId, _id } = req.query;
  try {
    // 检查图片是否存在
    const photo = await Photo.findById(_id);
    if (!photo) return res.status(404).json(reqestError('照片不存在'));
    // 获取存储的图片路径
    const albumDir = path.join(__dirname, '../upload/photos', userId, photo.albumId.toString());
    const imagePath = path.join(albumDir, photo.fileName);
    await Photo.findByIdAndDelete(_id); // 执行删除
    // 检查文件是否存在并删除图片
    if (fs.existsSync(imagePath)) {
      await fs.unlink(imagePath, (err) => {
        if (err) return res.status(500).json(requestError('数据库记录已删除，但照片删除失败', err.message));
      });
    }
    res.json(success('照片删除成功'));
  } catch (err) {
    res.status(500).json(requestError('照片删除失败', err.message));
  }
});


// 清空相册
router.delete('/clear', async (req, res) => {
  const { userId, albumId } = req.query;

  if (!userId || !albumId) {
    return res.status(400).json(requestError('缺少 userId 或 albumId'));
  }

  try {
    // 查找所有属于该相册的图片
    const photos = await Photo.find({ albumId });

    if (!photos.length) {
      return res.json(success('该相册下没有照片需要删除'));
    }

    // 构建相册目录路径
    const albumDir = path.join(__dirname, '../upload/photos', userId, albumId);

    // 删除数据库记录
    await Photo.deleteMany({ albumId });

    // 遍历每个文件，尝试删除
    for (const photo of photos) {
      const imagePath = path.join(albumDir, photo.fileName);
      if (fs.existsSync(imagePath)) {
        try {
          fs.unlinkSync(imagePath);
        } catch (err) {
          console.warn(`删除图片失败: ${photo.fileName}`, err);
        }
      }
    }

    res.json(success('相册已清空'));
  } catch (err) {
    res.status(500).json(requestError('清空相册失败', err.message));
  }
});



// 处理包含文件上传的表单-编辑图片
router.put('/edit', multer().none(), async (req, res) => {
  try {
    const { _id, name, desc, shootTime } = req.body;
    console.log(_id, name, desc, shootTime);
    await Photo.updateOne({ _id }, { name, desc, shootTime });
    res.status(200).json(success('照片编辑成功'));
  } catch (err) {
    res.status(500).json(requestError('照片编辑失败', err.message));
  }
});

module.exports = router;
