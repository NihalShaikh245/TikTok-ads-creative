// Enhanced form validation utilities with API integration

export const validateCampaignName = (name) => {
  if (!name || name.trim() === '') {
    return 'Campaign name is required';
  }
  if (name.length < 3) {
    return 'Campaign name must be at least 3 characters';
  }
  if (name.length > 100) {
    return 'Campaign name must be 100 characters or less';
  }
  if (!/^[a-zA-Z0-9\s\-_]+$/.test(name)) {
    return 'Campaign name can only contain letters, numbers, spaces, hyphens, and underscores';
  }
  return '';
};

export const validateAdText = (text) => {
  if (!text || text.trim() === '') {
    return 'Ad text is required';
  }
  if (text.length > 100) {
    return 'Ad text must be 100 characters or less';
  }
  if (text.trim().length < 10) {
    return 'Ad text should be at least 10 characters';
  }
  
  // Check for potentially problematic content
  const blacklist = [
    'free money',
    'get rich quick',
    '100% guarantee',
    'click here',
    'buy now',
    'limited time'
  ];
  
  const lowerText = text.toLowerCase();
  for (const phrase of blacklist) {
    if (lowerText.includes(phrase)) {
      return 'Ad text may be flagged by TikTok\'s review system';
    }
  }
  
  return '';
};

export const validateMusicSelection = (objective, musicOption, musicId, uploadedMusicId) => {
  // Check for Conversions objective
  if (objective === 'CONVERSIONS' && musicOption === 'none') {
    return 'NO_MUSIC_FOR_CONVERSIONS';
  }
  
  // Validate based on music option
  switch (musicOption) {
    case 'existing':
      if (!musicId || musicId.trim() === '') {
        return 'MUSIC_ID_REQUIRED';
      }
      if (!/^\d+$/.test(musicId.trim())) {
        return 'MUSIC_ID_FORMAT';
      }
      break;
      
    case 'upload':
      if (!uploadedMusicId) {
        return 'MUSIC_UPLOAD_REQUIRED';
      }
      break;
      
    case 'none':
      // No validation needed if allowed
      break;
      
    default:
      return 'INVALID_MUSIC_OPTION';
  }
  
  return null;
};

export const validateForm = (formData) => {
  const errors = {};
  
  // Campaign name
  const campaignNameError = validateCampaignName(formData.campaignName);
  if (campaignNameError) errors.campaignName = campaignNameError;
  
  // Ad text
  const adTextError = validateAdText(formData.adText);
  if (adTextError) errors.adText = adTextError;
  
  // CTA
  if (!formData.cta) {
    errors.cta = 'CTA is required';
  }
  
  // Music selection
  const musicError = validateMusicSelection(
    formData.objective,
    formData.musicOption,
    formData.musicId,
    formData.uploadedMusicId
  );
  
  if (musicError) {
    switch (musicError) {
      case 'NO_MUSIC_FOR_CONVERSIONS':
        errors.musicOption = 'Music is required for Conversions objective';
        break;
      case 'MUSIC_ID_REQUIRED':
        errors.musicId = 'Music ID is required';
        break;
      case 'MUSIC_ID_FORMAT':
        errors.musicId = 'Music ID must contain only numbers';
        break;
      case 'MUSIC_UPLOAD_REQUIRED':
        errors.musicOption = 'Please complete music upload first';
        break;
      case 'INVALID_MUSIC_OPTION':
        errors.musicOption = 'Please select a valid music option';
        break;
    }
  }
  
  // Advertiser ID
  if (!formData.advertiserId) {
    errors.advertiser = 'Ad account is required';
  }
  
  return errors;
};

// Get human-readable error messages
export const getValidationErrorMessage = (errorCode) => {
  const errorMap = {
    'NO_MUSIC_FOR_CONVERSIONS': 'Music is required when objective is Conversions. Please select a music option.',
    'MUSIC_ID_REQUIRED': 'Please enter a Music ID when using existing music.',
    'MUSIC_ID_FORMAT': 'Music ID must contain only numbers.',
    'MUSIC_UPLOAD_REQUIRED': 'Please complete the music upload process before submitting.',
    'INVALID_MUSIC_OPTION': 'Please select a valid music option.',
    'CAMPAIGN_NAME_EXISTS': 'A campaign with this name already exists. Please choose a different name.',
    'AD_TEXT_VIOLATION': 'Ad text violates TikTok advertising policies. Please revise your text.',
    'GEO_RESTRICTED': 'This action is not available in your region.',
    'TOKEN_EXPIRED': 'Your session has expired. Please reconnect your account.',
    'INSUFFICIENT_PERMISSIONS': 'You don\'t have permission to perform this action.'
  };
  
  return errorMap[errorCode] || 'Please check your input and try again.';
};

// Sanitize form data for API submission
export const sanitizeFormData = (formData) => {
  return {
    campaignName: formData.campaignName.trim(),
    objective: formData.objective,
    adText: formData.adText.trim(),
    cta: formData.cta,
    musicOption: formData.musicOption,
    musicId: formData.musicId ? formData.musicId.trim() : '',
    uploadedMusicId: formData.uploadedMusicId || '',
    advertiserId: formData.advertiserId
  };
};