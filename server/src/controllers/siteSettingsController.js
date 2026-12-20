import SiteSettings from '../models/SiteSettings.js';

export const getOrCreateSiteSettings = async () => {
  let settings = await SiteSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await SiteSettings.create({ key: 'default' });
  }
  return settings;
};

export const getSiteSettings = async (_req, res, next) => {
  try {
    const settings = await getOrCreateSiteSettings();
    res.set('Cache-Control', 'no-store');
    res.json({ settings });
  } catch (err) {
    next(err);
  }
};

export const updateSiteSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSiteSettings();
    const allowedFields = [
      'brandName',
      'brandSubName',
      'tagline',
      'announcementText',
      'announcementCode',
      'heroImage',
      'heroTitleLine1',
      'heroTitleHighlight',
      'heroDescription',
      'lookbookImage',
      'lookbookEyebrow',
      'lookbookTitle1',
      'lookbookTitleHighlight',
      'lookbookDescription',
      'categories',
      'contact',
      'footerAbout',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    }

    await settings.save();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
};
