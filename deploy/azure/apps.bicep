param location string
param name string
param acrLoginServer string
param pullerId string
param imageTag string
param minReplicas int = 1
param appBaseUrl string
param corsOrigins string
param cookieSameSite string = 'none'
param dbUrl string
param flywayUrl string
param dbUser string
param dbMigrationUser string
param dbPoolSize string = '4'
@secure()
param dbPassword string
@secure()
param dbMigrationPassword string
@secure()
param viabilityKey string
@secure()
param vapidPublicKey string
@secure()
param vapidPrivateKey string
param vapidSubject string
@secure()
param emailWebhookSecret string
param smtpHost string
param smtpPort string = '587'
param smtpUser string = ''
@secure()
param smtpPassword string = ''
param emailFrom string = 'noreply@localhost'

resource logs 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: '${name}-logs'
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

resource env 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${name}-env'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
  }
}

var viabilityUrl = 'http://${name}-viability.internal.${env.properties.defaultDomain}'

resource viability 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${name}-viability'
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${pullerId}': {}
    }
  }
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      activeRevisionsMode: 'Single'
      registries: [
        {
          server: acrLoginServer
          identity: pullerId
        }
      ]
      ingress: {
        external: false
        targetPort: 8090
        transport: 'http'
        allowInsecure: true
      }
      secrets: [
        {
          name: 'viability-key'
          value: viabilityKey
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'viability'
          image: '${acrLoginServer}/kam-viability:${imageTag}'
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: [
            {
              name: 'VIABILITY_KEY'
              secretRef: 'viability-key'
            }
          ]
          probes: [
            {
              type: 'Liveness'
              httpGet: {
                path: '/health'
                port: 8090
                scheme: 'HTTP'
              }
              initialDelaySeconds: 15
              periodSeconds: 30
              failureThreshold: 5
            }
          ]
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: 1
      }
    }
  }
}

resource api 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${name}-api'
  location: location
  dependsOn: [
    viability
  ]
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${pullerId}': {}
    }
  }
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      activeRevisionsMode: 'Single'
      registries: [
        {
          server: acrLoginServer
          identity: pullerId
        }
      ]
      ingress: {
        external: true
        targetPort: 8080
        transport: 'auto'
        allowInsecure: false
      }
      secrets: [
        { name: 'db-password', value: dbPassword }
        { name: 'db-migration-password', value: dbMigrationPassword }
        { name: 'viability-key', value: viabilityKey }
        { name: 'vapid-public', value: vapidPublicKey }
        { name: 'vapid-private', value: vapidPrivateKey }
        { name: 'email-webhook', value: emailWebhookSecret }
      ]
    }
    template: {
      containers: [
        {
          name: 'api'
          image: '${acrLoginServer}/kam-api:${imageTag}'
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: [
            { name: 'SPRING_PROFILES_ACTIVE', value: 'prod' }
            { name: 'PORT', value: '8080' }
            { name: 'DB_URL', value: dbUrl }
            { name: 'FLYWAY_URL', value: flywayUrl }
            { name: 'DB_USER', value: dbUser }
            { name: 'DB_PASSWORD', secretRef: 'db-password' }
            { name: 'DB_MIGRATION_USER', value: dbMigrationUser }
            { name: 'DB_MIGRATION_PASSWORD', secretRef: 'db-migration-password' }
            { name: 'DB_POOL_SIZE', value: dbPoolSize }
            { name: 'VIABILITY_URL', value: viabilityUrl }
            { name: 'VIABILITY_KEY', secretRef: 'viability-key' }
            { name: 'VAPID_PUBLIC_KEY', secretRef: 'vapid-public' }
            { name: 'VAPID_PRIVATE_KEY', secretRef: 'vapid-private' }
            { name: 'VAPID_SUBJECT', value: vapidSubject }
            { name: 'EMAIL_WEBHOOK_SECRET', secretRef: 'email-webhook' }
            { name: 'SMTP_HOST', value: smtpHost }
            { name: 'SMTP_PORT', value: smtpPort }
            { name: 'SMTP_USER', value: smtpUser }
            { name: 'SMTP_PASSWORD', value: smtpPassword }
            { name: 'EMAIL_FROM', value: emailFrom }
            { name: 'APP_BASE_URL', value: appBaseUrl }
            { name: 'CORS_ORIGINS', value: corsOrigins }
            { name: 'COOKIE_SAME_SITE', value: cookieSameSite }
          ]
          probes: [
            {
              type: 'Liveness'
              httpGet: {
                path: '/api/health'
                port: 8080
                scheme: 'HTTP'
              }
              initialDelaySeconds: 40
              periodSeconds: 30
              failureThreshold: 5
            }
          ]
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: 2
      }
    }
  }
}

output apiUrl string = 'https://${api.properties.configuration.ingress.fqdn}'
output viabilityUrl string = viabilityUrl
