export const formatBusinessNumber = (value: string) => {
  if (!value) return '';
  const onlyNums = value.replace(/[^0-9]/g, '');
  
  if (onlyNums.length > 10) {
    if (onlyNums.length <= 6) return onlyNums;
    return `${onlyNums.slice(0, 6)}-${onlyNums.slice(6, 13)}`;
  } else {
    if (onlyNums.length <= 3) return onlyNums;
    if (onlyNums.length <= 5) return `${onlyNums.slice(0, 3)}-${onlyNums.slice(3)}`;
    return `${onlyNums.slice(0, 3)}-${onlyNums.slice(3, 5)}-${onlyNums.slice(5, 10)}`;
  }
};

export const validateBusinessNumber = (value: string): boolean => {
  const onlyNums = value.replace(/[^0-9]/g, '');

  if (onlyNums.length === 10) {
    const weights = [1, 3, 7, 1, 3, 7, 1, 3];
    let sum = 0;
    
    for (let i = 0; i < 8; i++) {
        sum += (parseInt(onlyNums[i], 10) * weights[i]) % 10;
    }
    const val = parseInt(onlyNums[8], 10) * 5;
    sum += Math.floor(val / 10) + (val % 10);
    
    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit === parseInt(onlyNums[9], 10);
  } else if (onlyNums.length === 13) {
    const weights = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
    let sum = 0;
    
    for (let i = 0; i < 12; i++) {
        sum += parseInt(onlyNums[i], 10) * weights[i];
    }
    
    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit === parseInt(onlyNums[12], 10);
  }
  
  return false;
};
