// Metadata handler (docs/06 §3.1).
const { success } = require('../utils/response.util');
const categoryRepo = require('../repositories/category.repo');

exports.list = async (req, res, next) => {
  try {
    const data = await categoryRepo.listActive();
    return success(res, data, 'Categories fetched');
  } catch (err) {
    return next(err);
  }
};
