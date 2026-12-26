export function generateGoogleFormScript(webhookUrl: string, token: string) {
  return `function onFormSubmit(e) {
  const response = e.response;
  const responses = Object.fromEntries(
    response.getItemResponses().map(function (item) {
      return [item.getItem().getTitle(), item.getResponse()];
    })
  );
  const payload = {
    formId: e.source.getId(),
    formTitle: e.source.getTitle(),
    responseId: response.getId(),
    timestamp: response.getTimestamp().toISOString(),
    respondentEmail: response.getRespondentEmail() || null,
    responses: responses
  };
  UrlFetchApp.fetch(${JSON.stringify(webhookUrl)}, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: ${JSON.stringify(`Bearer ${token}`)} },
    payload: JSON.stringify(payload)
  });
}`;
}
