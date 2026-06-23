import StudentStatusList from '../components/StudentStatusList.jsx';

export default function Alumni() {
  return (
    <StudentStatusList
      status="alumni"
      title="Alumni"
      subtitle="Former students who have graduated"
      emptyText="Students you mark as alumni from the Students List will appear here."
      icon="graduation-cap"
      extraColumns={[{ key: 'alumni_year', label: 'Graduation Year' }]}
    />
  );
}
