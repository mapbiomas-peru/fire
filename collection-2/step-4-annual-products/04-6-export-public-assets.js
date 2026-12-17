
/**
 * MapBiomas Fire Peru - Collection 2
 * Step 4 - Subproducts
 * Export Public Assets
 *
 * Copies approved fire products to the public MapBiomas asset
 * repository, manages public read access, and optionally
 * assigns standardized product metadata.
 *
 * Reference: MapBiomas Fire Mapping Network - IPAM
 * Platform: Google Earth Engine
 */


// ============================================================
// 1. CONFIGURATION
// ============================================================

var country = 'peru';
var collection = '2';

var params = {
  version: 'v1',
  overwrite: false,
  makePublic: true,
  updateMetadata: false
};


// Select products to publish.
var selectedProducts = [
  // 'annual_burned',
  // 'annual_burned_coverage',
  // 'monthly_burned',
  // 'monthly_burned_coverage',
  // 'accumulated_burned',
  // 'accumulated_burned_coverage',
  // 'year_last_fire',
  // 'frequency_burned',
  // 'frequency_burned_coverage',
  // 'annual_burned_id',
  'annual_burned_area_ha',
  'annual_burned_scar_size_range'
];


// ============================================================
// 2. INPUT AND OUTPUT PATHS
// ============================================================

var sourcePath = 'projects/mapbiomas-' + country +
  '/assets/FIRE/COLLECTION' + collection + '/FINAL_PRODUCTS/';

var destinationPath = 'projects/mapbiomas-public/assets/' +
  country + '/fire/collection' + collection + '/';

var productPrefix = 'mapbiomas_' + country +
  '_fire_collection' + collection + '_';


// ============================================================
// 3. PRODUCT METADATA
// ============================================================

// Define temporal types and band naming conventions.
var productMetadata = {

  annual_burned: {
    data_type: 'annual',
    band_format: 'burned_area_{year}'
  },

  annual_burned_coverage: {
    data_type: 'annual',
    band_format: 'burned_coverage_{year}'
  },

  monthly_burned: {
    data_type: 'monthly',
    band_format: 'burned_monthly_{year}'
  },

  monthly_burned_coverage: {
    data_type: 'monthly',
    band_format: 'burned_coverage_{year}'
  },

  accumulated_burned: {
    data_type: 'accumulated',
    band_format: 'fire_accumulated_{year1}_{year2}'
  },

  accumulated_burned_coverage: {
    data_type: 'accumulated',
    band_format: 'fire_accumulated_{year1}_{year2}'
  },

  frequency_burned: {
    data_type: 'accumulated',
    band_format: 'fire_frequency_{year1}_{year2}'
  },

  frequency_burned_coverage: {
    data_type: 'accumulated',
    band_format: 'fire_frequency_{year1}_{year2}'
  },

  year_last_fire: {
    data_type: 'accumulated',
    band_format: 'year_last_fire_{year}'
  },

  annual_burned_id: {
    data_type: 'annual',
    band_format: 'scar_id_{year}'
  },

  annual_burned_area_ha: {
    data_type: 'annual',
    band_format: 'scar_area_ha_{year}'
  },

  annual_burned_scar_size_range: {
    data_type: 'annual',
    band_format: 'scar_area_ha_{year}'
  }

};


// ============================================================
// 4. AUXILIARY FUNCTIONS
// ============================================================

// Generate the standardized product name.
function buildProductName(suffix) {

  return productPrefix + suffix + '_' + params.version;

}


// Check whether an asset exists.
function assetExists(assetId) {

  try {
    return !!ee.data.getAsset(assetId);
  } catch (error) {
    return false;
  }

}


// Assign standardized product metadata.
function setProductMetadata(assetId, suffix) {

  var metadata = productMetadata[suffix];

  if (!metadata) {
    print('Metadata unavailable for:', suffix);
    return;
  }

  ee.data.setAssetProperties(assetId, {
    data_type: metadata.data_type,
    band_format: metadata.band_format,
    version: params.version
  });

  print('Metadata updated:', assetId);

}


// ============================================================
// 5. PUBLICATION
// ============================================================

// Copy an approved product to the public asset repository.
function publishProduct(suffix) {

  var name = buildProductName(suffix);

  var sourceAsset = sourcePath + name;
  var destinationAsset = destinationPath + name;

  print('Processing:', name);

  if (!assetExists(sourceAsset)) {
    print('Source asset unavailable:', sourceAsset);
    return;
  }

  if (assetExists(destinationAsset) && !params.overwrite) {
    print('Publication skipped. Asset already exists:', destinationAsset);
    return;
  }

  try {

    // Copy the original asset without reprocessing.
    ee.data.copyAsset(
      sourceAsset,
      destinationAsset,
      params.overwrite
    );

    print('Asset copied:', destinationAsset);

    // Assign standardized metadata when enabled.
    if (params.updateMetadata) {
      setProductMetadata(destinationAsset, suffix);
    }

    // Enable public read access.
    if (params.makePublic) {

      ee.data.setAssetAcl(destinationAsset, {
        all_users_can_read: true
      });

      print('Public read access enabled:', destinationAsset);

    }

    print('Publication completed:', name);

  } catch (error) {

    print('Publication failed:', name, error);

  }

}


// ============================================================
// 6. EXECUTION
// ============================================================

// Ensure the destination folder exists before publication.
if (assetExists(destinationPath.slice(0, -1))) {

  print('Selected products:', selectedProducts.length);

  selectedProducts.forEach(publishProduct);

} else {

  print('Destination folder unavailable:', destinationPath);

}
