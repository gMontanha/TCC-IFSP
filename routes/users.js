import express from 'express';
import AWS from 'aws-sdk';
import { authenticateToken } from '../app.js';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';

const router = express.Router();

dotenv.config();
AWS.config.update({
    region: 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
});
const dynamoDB = new AWS.DynamoDB.DocumentClient();

router.get('/', authenticateToken, (req, res) => {
    const userData = {
        email: req.user.email,
        name: req.user.name
    };
    res.render('userpage/user', { user: userData });
});

router.get('/schedule', authenticateToken, async (req, res) => {
    try {
        const params = {
            TableName: 'workSchedules',
            Key: {
                email: req.user.email
            },
        };
        const result = await dynamoDB.get(params).promise();
        const workSchedule = result.Item ? result.Item.workDays : [];
        const userData = {
            email: req.user.email,
            name: req.user.name
        };
        res.render('userpage/schedule', { workSchedule, user: userData });
    } catch (error) {
        console.error('Error fetching schedule:', error);
        res.status(500).send('Error fetching work schedule');
    }
});

router.post('/schedule', authenticateToken, async (req, res) => {
    try {
        const schedule = req.body.schedule; // Obtenha o schedule do formulário
        const workDays = Object.keys(schedule).map(day => ({
            day: day,
            start: schedule[day].start,
            end: schedule[day].end
        }));

        const params = {
            TableName: 'workSchedules',
            Item: {
                email: req.user.email,
                workDays: workDays,
                createdAt: new Date().toISOString()
            }
        };

        await dynamoDB.put(params).promise();
        res.redirect('/user/schedule');
    } catch (error) {
        console.error('Error saving schedule:', error);
        res.status(500).send('Error saving work schedule');
    }
});

// Rota GET para buscar os serviços do usuário
router.get('/services', authenticateToken, async (req, res) => {

    try {
        const params = {
            TableName: 'userServices',
            Key: {
                email: req.user.email,
            }
        };
  
        const result = await dynamoDB.get(params).promise();
        const userServices = result.Item ? result.Item.services : [];
        const userData = {
            email: req.user.email,
            name: req.user.name
        };
        res.render('userpage/services', { userServices, user: userData });
    } catch (error) {
        console.error('Error fetching services:', error);
        res.status(500).json({ error: 'Could not fetch services' });
    }
});
  
  // Rota POST para adicionar ou atualizar os serviços do usuário
  router.post('/services', authenticateToken, async (req, res) => {
    const { userServices } = req.body; // List of services provided by the user

    if (!Array.isArray(userServices)) {
        return res.status(400).json({ error: 'Invalid services format. Must be an array.' });
    }

    try {
        const params = {
            TableName: 'userServices',
            Key: {
                email: req.user.email
            },
            UpdateExpression: 'SET #services = list_append(if_not_exists(#services, :empty_list), :new_services)',
            ExpressionAttributeNames: {
                '#services': 'services'
            },
            ExpressionAttributeValues: {
                ':new_services': userServices,
                ':empty_list': []
            },
            ReturnValues: 'ALL_NEW'
        };

        const result = await dynamoDB.update(params).promise();
        res.redirect('/user/services');
    } catch (error) {
        console.error('Error saving services:', error);
        res.status(500).json({ error: 'Could not save services' });
    }
});

// Rota POST para deletar um serviço específico
router.post('/services/delete', authenticateToken, async (req, res) => {
    const { email } = req.user;
    const { serviceName } = req.body; 

    try {
        
        const getParams = {
            TableName: 'userServices',
            Key: { email }
        };

        const data = await dynamoDB.get(getParams).promise();

        if (!data.Item || !Array.isArray(data.Item.services)) {
            // Sem serviços para deletar
            return res.redirect('/user/services');
        }

        // Filtra o serviço a deletar
        const updatedServices = data.Item.services.filter(service => service.name !== serviceName);

        const updateParams = {
            TableName: 'userServices',
            Key: { email },
            UpdateExpression: 'SET #services = :updatedServices',
            ExpressionAttributeNames: {
                '#services': 'services'
            },
            ExpressionAttributeValues: {
                ':updatedServices': updatedServices
            },
            ReturnValues: 'ALL_NEW'
        };

        const result = await dynamoDB.update(updateParams).promise();
        //console.log('Updated services after deletion:', result.Attributes);
        res.redirect('/user/services');
    } catch (error) {
        console.error('Error deleting service:', error);
        res.status(500).send('Could not delete service');
    }
});

// rota GET para locação/endereço
router.get('/location', authenticateToken, async (req, res) => {

    try {
        const params = {
            TableName: 'jobLocation',
            Key: {
                email: req.user.email
            }
        };
  
        const result1 = await dynamoDB.get(params).promise();
        const locationName = result1.Item ? result1.Item.name : [];
        const result2 = await dynamoDB.get(params).promise();
        const address = result2.Item ? result2.Item.address : [];

        const userData = {
            email: req.user.email,
            name: req.user.name
        };
        res.render('userpage/location', { locationName, address, user: userData });
    } catch (error) {
        console.error('Error fetching locations:', error);
        res.status(500).json({ error: 'Could not fetch location' });
    }
});
  
// rota POST para locação/endereço
router.post('/location', authenticateToken, async (req, res) => {

    const name = req.body.name;
    const address = req.body.address; // Lista de serviços fornecidos pelo cliente
  
    try {
        const params = {
            TableName: 'jobLocation',
            Item: {
                email: req.user.email,
                name: name,
                address: address // Lista de serviços com duração
            }
        };
    
        await dynamoDB.put(params).promise();
        res.redirect('/user/location');
    } catch (error) {
        console.error('Error saving location:', error);
        res.status(500).json({ error: 'Could not save location' });
    }
});

// Route for chatbot info page (internal)
router.get('/chatbot-info', authenticateToken, async (req, res) => {
    try {
        const email = req.user.email;
        
        // Check if user has required data
        const jobLocationParams = {
            TableName: 'jobLocation',
            Key: { 
                email: email 
            }
        };

        const servicesParams = {
            TableName: 'userServices',
            Key: {
                email: email 
            }
        };

        const scheduleParams = {
            TableName: 'workSchedules',
            Key: {
                email: email 
            }
        };

        const [locationData, servicesData, scheduleData] = await Promise.all([
            dynamoDB.get(jobLocationParams).promise(),
            dynamoDB.get(servicesParams).promise(),
            dynamoDB.get(scheduleParams).promise()
        ]);

        // Generate the chatbot URL
        const chatbotUrl = `${req.protocol}://${req.get('host')}/user/chatbot/${email}`;
        
        const userData = {
            email: req.user.email,
            name: req.user.name
        };

        // Check if all required data is available
        const hasRequiredData = locationData.Item && servicesData.Item && scheduleData.Item;
        
        // Generate QR code data URL if data is available
        let qrCodeDataUrl = null;
        if (hasRequiredData) {
            try {
                qrCodeDataUrl = await QRCode.toDataURL(chatbotUrl, {
                    width: 256,
                    margin: 2,
                    color: {
                        dark: '#000000',
                        light: '#FFFFFF'
                    }
                });
            } catch (qrError) {
                console.error('Error generating QR code:', qrError);
            }
        }
        
        res.render('userpage/chatbot-info', {
            user: userData,
            chatbotUrl: chatbotUrl,
            hasRequiredData: hasRequiredData,
            qrCodeDataUrl: qrCodeDataUrl,
            missingData: {
                location: !locationData.Item,
                services: !servicesData.Item,
                schedule: !scheduleData.Item
            }
        });
    } catch (error) {
        console.error('Error fetching chatbot info:', error);
        res.status(500).send('Error loading chatbot information');
    }
});

// Route for actual chatbot (external)
router.get('/chatbot/:id', async (req, res) => {
    try {
        const email = req.params.id;

        // Fetch business details from DynamoDB.
        const jobLocationParams = {
            TableName: 'jobLocation',
            Key: { 
                email: email 
            }
        };

        const servicesParams = {
            TableName: 'userServices',
            Key: {
                email: email 
            }
        };

        const scheduleParams = {
            TableName: 'workSchedules',
            Key: {
                email: email 
            }
        };

        const [locationData, servicesData, scheduleData] = await Promise.all([
            dynamoDB.get(jobLocationParams).promise(),
            dynamoDB.get(servicesParams).promise(),
            dynamoDB.get(scheduleParams).promise()
        ]);

        if (!locationData.Item || !servicesData.Item) {
            return res.status(404).send('Preencha todos os dados antes de poder usar o Chatbot');
        }

        const businessAddress = locationData.Item ? locationData.Item.address : [];
        const businessName = locationData.Item ? locationData.Item.name : [];
        const services = servicesData.Item ? servicesData.Item.services : [];
        const workSchedule = scheduleData.Item ? scheduleData.Item.workDays : [];
        
        res.render('userpage/chatbot', {
            email,
            businessName,
            businessAddress,
            services: JSON.stringify(services),
            workSchedule: JSON.stringify(workSchedule)
        });
    } catch (error) {
        console.error('Error fetching chatbot data:', error);
        res.status(500).json({ error: 'Could not fetch chatbot data' });
    }
});

// Rota GET para buscar time e serviceDuration de um date específico
router.get("/chatbot/:id/appointment/:date", async (req, res) => {
    const email = req.params.id;
    const date = req.params.date;
  
    const params = {
      TableName: 'clientAppointments',
      KeyConditionExpression: "email = :email AND begins_with(appointmentId, :date)",
      ExpressionAttributeValues: {
        ":email": email,
        ":date": date,
      },
      ProjectionExpression: "timeHour, serviceDuration", // Retorna apenas os campos desejados
    };
  
    try {
      const data = await dynamoDB.query(params).promise();
  
      // Mapear os itens para retornar apenas os campos relevantes
      const appointments = data.Items.map((item) => ({
        timeHour: item.timeHour,
        serviceDuration: item.serviceDuration,
      }));
  
      res.status(200).json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      res.status(500).json({ error: "Could not fetch appointments" });
    }
});

router.post('/chatbot/:id/appointment', async (req, res) => {
    try {
        const email = req.params.id; // Email do local (partition key)
        const { clientName, emailAddress, service, date, timeHour, serviceDuration, expiration } = req.body;

        // Verificar campos obrigatórios
        if (!clientName || !emailAddress || !service || !date || !timeHour || !serviceDuration || !expiration) {
            return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
        }

        // Gerar um ID único para o agendamento
        const appointmentId = `${date}_${uuidv4()}`;

        // Configurar o item para salvar no DynamoDB
        const params = {
            TableName: 'clientAppointments',
            Item: {
                email, // Partition key
                appointmentId, // Sort key
                clientName,
                emailAddress,
                service,
                date,
                timeHour,
                serviceDuration,
                expiration,
                createdAt: new Date().toISOString() // Adiciona timestamp
            }
        };

        // Salvar no DynamoDB
        await dynamoDB.put(params).promise();

        // Resposta de sucesso
        res.status(201).json({ message: 'Agendamento salvo com sucesso!' });
    } catch (error) {
        console.error('Erro ao salvar agendamento:', error); // Log detalhado
        res.status(500).json({ error: 'Não foi possível salvar o agendamento.' });
    }
});

// Rota para buscar compromissos
router.get('/appointments', authenticateToken, async (req, res) => {
    const email = req.user.email; // Assume que o email do usuário logado está disponível em req.user
    const params = {
      TableName: 'clientAppointments',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': email,
      },
    };

    const userData = {
        email: req.user.email,
        name: req.user.name
    };
  
    try {
      const result = await dynamoDB.query(params).promise();
      res.render('userpage/appointments', { appointments: result.Items, user: userData });
    } catch (err) {
      console.error(err);
      res.status(500).send('Erro ao buscar compromissos.');
    }
  });
  
  // Rota para deletar compromissos
router.post('/appointments/delete', authenticateToken, async (req, res) => {
    const email = req.user.email;
    const { appointmentId }= req.body;
  
    const params = {
      TableName: 'clientAppointments', 
      Key: {
        email: email,
        appointmentId: appointmentId,
      },
    };
  
    try {
      await dynamoDB.delete(params).promise();
      res.redirect('/user/appointments');
    } catch (err) {
      console.error(err);
      res.status(500).send('Erro ao deletar compromisso.');
    }
});


export default router;