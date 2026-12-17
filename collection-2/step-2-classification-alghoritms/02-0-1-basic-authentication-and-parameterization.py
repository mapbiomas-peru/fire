# MapBiomas Fire Classification Algorithms 02-0-1-basic-authentication-and-parameterization.py 

### Step A_0_1 - Basic parameterizarion and Google Autehenticates to using this interfaces
### Step A_0_2 - Algorithm for logging interface monitoring records in a JSON file on Google Cloud.

# A_0_1 - Basic parameterizarion and Google Autehenticates to using this interfaces
# Specify the country for processing. Available options: ['bolivia', 'colombia', 'chile', 'peru', 'paraguay', 'guyana']
country = 'peru'  # Set the country from the available options
# Define the current Collection
collection = 'collection2' # collection1, collection2, collection3
# Specify the name of the institution or institutions that performed the classification for this collection
source_name = 'MapBiomas-Fuego'
# Set a specific timezone if needed, e.g., 'America/Sao_Paulo' - automatic choice in None case
specified_timezone = None
# Opening and closing filters
closing_filter_size = False   # valid inputs: None (default 4), False (skip), int N (1,2,3,4,5,6...) for NxN closing
opening_filter_size = None    # valid inputs: None (default 2), False (skip), int N (1,2,3,4,5,6...) for NxN opening

# --- --- --- --- # These code should be fixed
def authenticates(ee_project,bucketName):
    import ee
    ee.Authenticate()
    ee.Initialize(project=ee_project)

    # Authenticate with Google Cloud (necessary when using Colab)
    from google.colab import auth
    auth.authenticate_user()

    # Initialize Google Cloud Storage client and define the bucket name
    from google.cloud import storage
    client = storage.Client()
    bucket = client.get_bucket(bucketName)

# Import and authenticate libraries for Google cloud services
ee_project = f'mapbiomas-{country}'  # Set the project name based on the selected country
bucket_name = 'mapbiomas-fire'

# Call the authentication function with the correct project and bucket names
authenticates(ee_project, bucket_name)

# Define the path to the classification algorithms scripts
algorithms = f'/content/brazil-fire/network/version_02/classification_algorithms'

# A_0_2 Algorithm for logging interface monitoring records in a JSON file on Google Cloud.
exec(open(f'{algorithms}/A_0_2_log_algorithm_monitor.py').read())
