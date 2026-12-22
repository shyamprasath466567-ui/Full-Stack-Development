import jobs from '/src/jobs.json';

const JobDetails = ({ jobId }) => {
  const job = jobs.find((item) => item.id === jobId);

  if (!job) {
    return (
      <main className="container-xl lg:container m-auto px-4 py-10">
        <h1 className="text-2xl font-bold">Job not found</h1>
        <a className="text-indigo-600 underline" href="/">
          Back to jobs
        </a>
      </main>
    );
  }

  return (
    <main className="container-xl lg:container m-auto px-4 py-10">
      <a className="text-indigo-600 underline" href="/">
        Back to jobs
      </a>
      <article className="mt-6 rounded-xl bg-white p-6 shadow-md">
        <p className="text-gray-600">{job.type}</p>
        <h1 className="my-2 text-3xl font-bold">{job.title}</h1>
        <p className="text-orange-700">{job.location}</p>
        <p className="my-5">{job.description}</p>
        <p className="font-bold text-indigo-600">{job.salary} / Year</p>
        <hr className="my-5" />
        <h2 className="text-xl font-bold">{job.company.name}</h2>
        <p className="my-2">{job.company.description}</p>
        <p>Contact: {job.company.contactEmail}</p>
        <p>{job.company.contactPhone}</p>
      </article>
    </main>
  );
};

export default JobDetails;
