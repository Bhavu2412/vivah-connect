const successResponse = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const errorResponse = (res, message = 'Error', statusCode = 500, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};
const getDateFromAge = (age, isStartOfYear) => {
  const date = new Date();
  date.setFullYear(date.getFullYear()-age);
  if(isStartOfYear){
    date.setMonth(0); 
    date.setDate(1);
  } else{
    date.setMonth(11); 
    date.setDate(31);
  }
  return date
}
module.exports = { successResponse, errorResponse, getDateFromAge };
