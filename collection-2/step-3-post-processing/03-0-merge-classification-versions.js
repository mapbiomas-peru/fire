
/**
 * MapBiomas Fire Peru - Collection 1
 * Merge Classification Versions
 *
 * Combines burned area classifications from multiple versions
 * into a consolidated image, preserving burned pixels from
 * all input images.
 *
 * In overlapping burned areas, the last input image takes priority.
 *
 * Platform: Google Earth Engine
 * Date: 2025-07-28
 */


// ============================================================
// 1. CONFIGURATION
// ============================================================

var basePath = 'projects/mapbiomas-peru/assets/FIRE/COLLECTION1/CLASSIFICATION/';

var overwrite = false;


// ============================================================
// 2. INPUT DATA
// ============================================================

var imagesToProcess = [
  {
    versionName: 'burned_area_peru_l78_v45_region1_2013',
    outputPath: basePath + 'combined_burned_area_peru_v45',
    assetsToMerge: [
      basePath + 'burned_area_peru_v4/burned_area_peru_l78_v4_region1_2013',
      basePath + 'burned_area_peru_v5/burned_area_peru_l78_v5_region1_2013'
    ]
  },
  {
    versionName: 'burned_area_peru_l78_v45_region1_2014',
    outputPath: basePath + 'combined_burned_area_peru_v45',
    assetsToMerge: [
      basePath + 'burned_area_peru_v4/burned_area_peru_l78_v4_region1_2014',
      basePath + 'burned_area_peru_v5/burned_area_peru_l78_v5_region1_2014'
    ]
  }
];


// ============================================================
// 3. AUXILIARY FUNCTIONS
// ============================================================

// Check whether an asset exists.
function assetExists(assetId) {
  try {
    return !!ee.data.getAsset(assetId);
  } catch (error) {
    return false;
  }
}


// Create the output ImageCollection if it does not exist.
function createCollectionIfNotExists(assetId) {
  if (!assetExists(assetId)) {
    ee.data.createAsset({type: 'ImageCollection'}, assetId);
    print('Collection created:', assetId);
  }
}


// Merge burned area classifications and export the result.
function mergeAndExport(config) {

  var versionName = config.versionName;
  var outputPath = config.outputPath;
  var assetsToMerge = config.assetsToMerge;
  var outputAsset = outputPath + '/' + versionName;

  print('Processing:', versionName);

  // Check whether the output image already exists.
  var exists = assetExists(outputAsset);

  if (exists && !overwrite) {
    print('Export skipped. Asset already exists:', outputAsset);
    return;
  }

  // Ensure the output collection exists.
  createCollectionIfNotExists(outputPath);

  // Initialize the merged classification.
  var merged = ee.Image(0).rename('b1');

  // Preserve burned pixels from all input classifications.
  assetsToMerge.forEach(function(assetId) {
    var image = ee.Image(assetId);
    merged = merged.where(image.gt(0), image);
  });

  // Use the first input image as the spatial and metadata reference.
  var reference = ee.Image(assetsToMerge[0]);
  var region = reference.geometry().bounds();

  // Mask unburned pixels and assign output metadata.
  merged = merged.selfMask()
    .copyProperties(reference)
    .set('version', versionName);

  // Remove the existing output image if overwrite is enabled.
  if (exists && overwrite) {
    ee.data.deleteAsset(outputAsset);
    print('Existing asset deleted:', outputAsset);
  }

  // Export the merged classification.
  Export.image.toAsset({
    image: merged,
    description: versionName,
    assetId: outputAsset,
    pyramidingPolicy: {'.default': 'mode'},
    region: region,
    scale: 30,
    maxPixels: 1e13
  });

  print('Export task created:', outputAsset);
}


// ============================================================
// 4. PROCESSING
// ============================================================

imagesToProcess.forEach(mergeAndExport);
