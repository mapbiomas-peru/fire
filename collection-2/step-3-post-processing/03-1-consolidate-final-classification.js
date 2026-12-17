
/**
 * MapBiomas Fire Peru - Collection 1
 * Consolidate Final Classifications
 *
 * Consolidates approved burned area classifications through
 * direct asset copying or image export, removing version
 * identifiers from output asset names.
 *
 * Reference: MapBiomas Fire Working Group - IPAM
 * Authors: Wallace Silva and Vera Laisa
 * Platform: Google Earth Engine
 * Date: 2026-05
 */


// ============================================================
// 1. CONFIGURATION
// ============================================================

var country = 'peru';
var collection = '1';

var params = {
  useExport: true,              // true: export task; false: direct copy.
  overwrite: false,             // Replace existing assets.
  showAvailableVersions: true,  // List available classifications.
  scale: 30,
  maxPixels: 1e13
};


// ============================================================
// 2. INPUT DATA
// ============================================================

var basePath = 'projects/mapbiomas-' + country +
  '/assets/FIRE/COLLECTION' + collection + '/';

var sourcePath = basePath + 'CLASSIFICATION/';

var outputPath = basePath + 'CLASSIFICATION_COLLECTIONS/';

var noMaskCollection = outputPath +
  'collection' + collection + '_fire_no_mask_v1';

var maskCollection = outputPath +
  'collection' + collection + '_fire_mask_v1';


// Select approved classifications by region and year.
var finalCollection = [

  // Region 1 - 2013
  // 'burned_area_peru_v4/burned_area_peru_l78_v4_region1_2013',

  // Region 1 - 2014
  // 'burned_area_peru_v5/burned_area_peru_l78_v5_region1_2014',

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


// Create an ImageCollection if it does not exist.
function createCollectionIfNotExists(assetId) {

  if (!assetExists(assetId)) {
    ee.data.createAsset({type: 'ImageCollection'}, assetId);
    print('Collection created:', assetId);
  }

}


// List available classifications by region and year.
function listAvailableVersions() {

  var regions = {};
  var panel = ui.Panel();

  print('Available classifications:', panel);
  print('Copy selected asset IDs into finalCollection.');

  var collections = ee.data.listAssets(sourcePath).assets || [];

  collections.forEach(function(collectionAsset) {

    if (collectionAsset.type !== 'IMAGE_COLLECTION') {
      return;
    }

    var collectionName = collectionAsset.id.split('/').pop();

    try {

      var assets = ee.data.listAssets(collectionAsset.id).assets || [];

      assets.forEach(function(asset) {

        var imageName = asset.id.split('/').pop();
        var parts = imageName.split('_');

        var region = parts[parts.length - 2];
        var year = parts[parts.length - 1];

        if (!regions[region]) {
          regions[region] = {};
        }

        if (!regions[region][year]) {
          regions[region][year] = [];
        }

        regions[region][year].push(
          collectionName + '/' + imageName
        );

      });

    } catch (error) {
      print('Unable to list collection:', collectionAsset.id, error);
    }

  });

  // Display classifications grouped by region and year.
  Object.keys(regions).sort().forEach(function(region) {

    var regionPanel = ui.Panel([
      ui.Label(region, {
        fontSize: '22px',
        fontWeight: 'bold',
        color: 'red'
      })
    ]);

    panel.add(regionPanel);

    Object.keys(regions[region]).sort().forEach(function(year) {

      var yearPanel = ui.Panel([
        ui.Label(year, {
          fontSize: '16px',
          fontWeight: 'bold',
          color: 'green'
        })
      ]);

      regionPanel.add(yearPanel);

      regions[region][year].sort().forEach(function(assetId) {

        yearPanel.add(ui.Label(
          "// '" + assetId + "',",
          {margin: '0px'}
        ));

      });

    });

  });

}


// ============================================================
// 4. EXPORT AND COPY OPERATIONS
// ============================================================

// Export or copy an image according to the selected mode.
function runOperation(sourceAsset, destinationAsset, description) {

  if (params.useExport) {

    var image = ee.Image(sourceAsset);

    Export.image.toAsset({
      image: image,
      description: description,
      assetId: destinationAsset,
      pyramidingPolicy: {'.default': 'mode'},
      region: image.geometry(),
      scale: params.scale,
      maxPixels: params.maxPixels
    });

    print('Export task created:', destinationAsset);

  } else {

    ee.data.copyAsset(sourceAsset, destinationAsset);

    print('Asset copied:', destinationAsset);

  }

}


// Consolidate an approved classification.
function consolidateClassification(assetId) {

  var parts = assetId.split('/');

  // Validate the relative asset path.
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    print('Invalid asset ID:', assetId);
    return;
  }

  var imageName = parts[1];

  // Remove version identifiers from the output name.
  var outputName = imageName.replace(/_v\d+/g, '');

  var sourceAsset = sourcePath + assetId;
  var destinationAsset = noMaskCollection + '/' + outputName;

  print('Processing:', sourceAsset);

  // Validate the source asset.
  if (!assetExists(sourceAsset)) {
    print('Source asset unavailable:', sourceAsset);
    return;
  }

  var exists = assetExists(destinationAsset);

  // Skip existing assets unless overwrite is enabled.
  if (exists && !params.overwrite) {
    print('Operation skipped. Asset already exists:', destinationAsset);
    return;
  }

  try {

    // Remove the existing asset before replacement.
    if (exists && params.overwrite) {

      ee.data.deleteAsset(destinationAsset);

      print('Existing asset deleted:', destinationAsset);

    }

    runOperation(
      sourceAsset,
      destinationAsset,
      outputName
    );

  } catch (error) {
    print('Operation failed:', destinationAsset, error);
  }

}


// ============================================================
// 5. EXECUTION
// ============================================================

// Ensure that the output collections exist.
createCollectionIfNotExists(noMaskCollection);
createCollectionIfNotExists(maskCollection);

// Display available classification versions.
if (params.showAvailableVersions) {
  listAvailableVersions();
}

// Consolidate approved classifications.
print('Selected classifications:', finalCollection.length);

finalCollection.forEach(consolidateClassification);
